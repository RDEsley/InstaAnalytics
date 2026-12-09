// Acesso ao banco (somente servidor). Substitui as consultas que o navegador
// fazia direto no Supabase: agora tudo passa pelas API routes com a sessão
// verificada, e cada consulta de histórico é filtrada pelo usuário da sessão.
import { getPool } from './db';
import { AnalysisResult, SearchHistoryEntry, SearchHistoryFilters } from './types';

// Grava perfil, posts, métricas e a entrada no histórico do usuário.
export const storeAnalysisResults = async (analysis: AnalysisResult, userId: string): Promise<boolean> => {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');

    const { profile, posts, engagementMetrics: m } = analysis;
    const username = profile.username.toLowerCase();

    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO profiles
         (username, full_name, biography, follower_count, following_count, posts_count,
          profile_pic_url, is_private, is_verified, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now())
       ON CONFLICT (username) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         biography = EXCLUDED.biography,
         follower_count = EXCLUDED.follower_count,
         following_count = EXCLUDED.following_count,
         posts_count = EXCLUDED.posts_count,
         profile_pic_url = EXCLUDED.profile_pic_url,
         is_private = EXCLUDED.is_private,
         is_verified = EXCLUDED.is_verified,
         updated_at = now()
       RETURNING id`,
      [
        username,
        profile.fullName ?? null,
        profile.biography ?? null,
        profile.followersCount,
        profile.followingCount,
        profile.postsCount,
        profile.profilePicUrl ?? null,
        profile.isPrivate ?? false,
        profile.isVerified ?? false,
      ]
    );
    const profileId = rows[0].id;

    for (const post of posts) {
      await client.query(
        `INSERT INTO posts
           (profile_id, post_id, caption, likes_count, comments_count, timestamp,
            url, media_type, media_url, location_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (post_id) DO UPDATE SET
           profile_id = EXCLUDED.profile_id,
           caption = EXCLUDED.caption,
           likes_count = EXCLUDED.likes_count,
           comments_count = EXCLUDED.comments_count,
           timestamp = EXCLUDED.timestamp,
           url = EXCLUDED.url,
           media_type = EXCLUDED.media_type,
           media_url = EXCLUDED.media_url,
           location_name = EXCLUDED.location_name`,
        [
          profileId,
          post.id,
          post.caption,
          post.likesCount,
          post.commentsCount,
          post.timestamp || null,
          post.url,
          post.mediaType,
          post.mediaUrl ?? null,
          post.locationName ?? null,
        ]
      );
    }

    await client.query(
      `INSERT INTO engagement_metrics
         (profile_id, engagement_rate, posting_frequency, average_likes, average_comments,
          best_performing_post_id, best_post_by_likes_id, best_post_by_comments_id, best_post_by_engagement_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (profile_id) DO UPDATE SET
         engagement_rate = EXCLUDED.engagement_rate,
         posting_frequency = EXCLUDED.posting_frequency,
         average_likes = EXCLUDED.average_likes,
         average_comments = EXCLUDED.average_comments,
         best_performing_post_id = EXCLUDED.best_performing_post_id,
         best_post_by_likes_id = EXCLUDED.best_post_by_likes_id,
         best_post_by_comments_id = EXCLUDED.best_post_by_comments_id,
         best_post_by_engagement_id = EXCLUDED.best_post_by_engagement_id`,
      [
        profileId,
        m.engagementRate,
        m.postingFrequency,
        m.averageLikes,
        m.averageComments,
        m.bestPerformingPost?.id ?? null,
        m.bestPostByLikes?.id ?? null,
        m.bestPostByComments?.id ?? null,
        m.bestPostByEngagement?.id ?? null,
      ]
    );

    await client.query(
      `INSERT INTO search_history (username, result, status, user_id) VALUES ($1, $2, 'success', $3)`,
      [username, JSON.stringify(analysis), userId]
    );

    await client.query('COMMIT');
    return true;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Erro ao salvar análise:', error);
    return false;
  } finally {
    client.release();
  }
};

// Registra uma busca que falhou no histórico do usuário.
export const storeFailedSearch = async (userId: string, username: string, errorMessage: string): Promise<boolean> => {
  try {
    await getPool().query(
      `INSERT INTO search_history (username, result, status, error_message, user_id)
       VALUES ($1, NULL, 'error', $2, $3)`,
      [username.toLowerCase(), errorMessage, userId]
    );
    return true;
  } catch (error) {
    console.error('Erro ao salvar busca com falha:', error);
    return false;
  }
};

// Histórico do usuário com filtros e paginação.
export const getSearchHistory = async (
  userId: string,
  filters: SearchHistoryFilters
): Promise<{ entries: SearchHistoryEntry[]; total: number }> => {
  const where: string[] = ['user_id = $1'];
  const params: unknown[] = [userId];

  if (filters.username) {
    params.push(`%${filters.username.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    where.push(`username ILIKE $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    where.push(`status = $${params.length}`);
  }

  // Coluna e direção vêm de uma lista fixa (nunca do texto do usuário).
  const orderColumn = filters.orderBy === 'username' ? 'username' : 'timestamp';
  const orderDirection = filters.orderDirection === 'asc' ? 'ASC' : 'DESC';
  const limit = Math.min(Math.max(Math.trunc(filters.limit) || 5, 1), 100);
  const offset = (Math.max(Math.trunc(filters.page) || 1, 1) - 1) * limit;

  const whereSql = where.join(' AND ');
  const pool = getPool();
  const [list, count] = await Promise.all([
    pool.query(
      `SELECT id, username, timestamp, result, status, error_message
         FROM search_history
        WHERE ${whereSql}
        ORDER BY ${orderColumn} ${orderDirection}
        LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
    pool.query<{ total: string }>(`SELECT count(*) AS total FROM search_history WHERE ${whereSql}`, params),
  ]);

  const entries: SearchHistoryEntry[] = list.rows.map((row) => ({
    id: row.id,
    username: row.username,
    timestamp: row.timestamp ? new Date(row.timestamp).toISOString() : new Date().toISOString(),
    result: row.result as AnalysisResult,
    status: row.status as 'success' | 'error',
    error_message: row.error_message || undefined,
  }));

  return { entries, total: Number(count.rows[0]?.total ?? 0) };
};

// Apaga todo o histórico do usuário.
export const clearSearchHistory = async (userId: string): Promise<boolean> => {
  try {
    await getPool().query('DELETE FROM search_history WHERE user_id = $1', [userId]);
    return true;
  } catch (error) {
    console.error('Erro ao limpar histórico:', error);
    return false;
  }
};
