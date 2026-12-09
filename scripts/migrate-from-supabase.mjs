// Copia os dados do Supabase para o Neon: usuários (com as senhas atuais),
// perfis, posts, métricas e histórico de buscas.
//
// Uso:
//   SUPABASE_DB_URL="postgresql://postgres.xxxx:SENHA@aws-0-...pooler.supabase.com:5432/postgres" \
//   DATABASE_URL="postgresql://...neon.tech/neondb?sslmode=require" \
//   npm run db:migrate-from-supabase
//
// - SUPABASE_DB_URL: Supabase → Project Settings → Database → Connection string
//   (use a "Session pooler" ou a conexão direta; a senha é a do banco).
// - DATABASE_URL: connection string do Neon.
//
// O script é idempotente: linhas que já existem no Neon (mesmo id) são puladas,
// então pode rodar de novo com segurança. Ele só lê do Supabase, não altera nada lá.
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const sourceUrl = process.env.SUPABASE_DB_URL;
const targetUrl = process.env.DATABASE_URL;
if (!sourceUrl || !targetUrl) {
  console.error('Defina SUPABASE_DB_URL (origem) e DATABASE_URL (Neon, destino).');
  process.exit(1);
}

const source = new pg.Client({ connectionString: sourceUrl });
const target = new pg.Client({ connectionString: targetUrl });

const BATCH = 200;

// Insere linhas em lotes, pulando as que já existem (ON CONFLICT DO NOTHING).
async function insertRows(table, columns, rows) {
  let inserted = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const chunk = rows.slice(i, i + BATCH);
    const values = [];
    const tuples = chunk.map((row, r) => {
      const placeholders = columns.map((col, c) => {
        values.push(row[col] ?? null);
        return `$${r * columns.length + c + 1}`;
      });
      return `(${placeholders.join(', ')})`;
    });
    const quoted = columns.map((c) => `"${c}"`).join(', ');
    const res = await target.query(
      `INSERT INTO ${table} (${quoted}) VALUES ${tuples.join(', ')} ON CONFLICT DO NOTHING`,
      values
    );
    inserted += res.rowCount ?? 0;
  }
  return inserted;
}

// Colunas que existem na tabela de origem (deploys antigos podem não ter todas).
async function sourceColumns(table) {
  const { rows } = await source.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1`,
    [table]
  );
  return rows.map((r) => r.column_name);
}

async function copyTable(table, wanted, transform = (r) => r) {
  const available = await sourceColumns(table);
  if (available.length === 0) {
    console.log(`- ${table}: não existe no Supabase, pulando.`);
    return;
  }
  const columns = wanted.filter((c) => available.includes(c));
  const { rows } = await source.query(
    `SELECT ${columns.map((c) => `"${c}"`).join(', ')} FROM public.${table}`
  );
  const inserted = await insertRows(table, columns, rows.map(transform));
  console.log(`- ${table}: ${rows.length} lidas, ${inserted} inseridas.`);
}

await source.connect();
await target.connect();

try {
  // 1. Schema no Neon
  const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
  await target.query(schema);
  console.log('Schema aplicado no Neon.');

  await target.query('BEGIN');

  // 2. Usuários do Supabase Auth → Better Auth
  //    O id (uuid) é mantido, então o histórico continua ligado ao mesmo usuário.
  //    A senha (hash bcrypt) é copiada como está; o login aceita bcrypt.
  const { rows: users } = await source.query(`
    SELECT id::text AS id, email, encrypted_password,
           email_confirmed_at, created_at, updated_at,
           raw_user_meta_data->>'full_name' AS full_name
      FROM auth.users
     WHERE email IS NOT NULL
  `);

  const userRows = users.map((u) => ({
    id: u.id,
    name: u.full_name || u.email.split('@')[0],
    email: u.email.toLowerCase(),
    emailVerified: Boolean(u.email_confirmed_at),
    createdAt: u.created_at ?? new Date(),
    updatedAt: u.updated_at ?? u.created_at ?? new Date(),
  }));
  const insertedUsers = await insertRows(
    '"user"',
    ['id', 'name', 'email', 'emailVerified', 'createdAt', 'updatedAt'],
    userRows
  );
  console.log(`- usuários: ${users.length} lidos, ${insertedUsers} inseridos.`);

  // Conta "credential" (email/senha) só para quem ainda não tem uma no Neon.
  const { rows: existingAccounts } = await target.query(
    `SELECT "userId" FROM "account" WHERE "providerId" = 'credential'`
  );
  const { rows: targetUsers } = await target.query(`SELECT id FROM "user"`);
  const hasAccount = new Set(existingAccounts.map((a) => a.userId));
  const userIds = new Set(targetUsers.map((u) => u.id));
  const accountRows = users
    .filter((u) => u.encrypted_password && userIds.has(u.id) && !hasAccount.has(u.id))
    .map((u) => ({
      id: randomUUID(),
      accountId: u.id,
      providerId: 'credential',
      userId: u.id,
      password: u.encrypted_password,
      createdAt: u.created_at ?? new Date(),
      updatedAt: u.updated_at ?? u.created_at ?? new Date(),
    }));
  const insertedAccounts = await insertRows(
    '"account"',
    ['id', 'accountId', 'providerId', 'userId', 'password', 'createdAt', 'updatedAt'],
    accountRows
  );
  console.log(`- contas com senha: ${insertedAccounts} inseridas.`);

  // 3. Dados da aplicação (na ordem das chaves estrangeiras)
  await copyTable('profiles', [
    'id', 'username', 'full_name', 'biography', 'follower_count', 'following_count', 'posts_count',
    'profile_pic_url', 'is_private', 'is_verified', 'created_at', 'updated_at',
  ]);
  await copyTable('posts', [
    'id', 'profile_id', 'post_id', 'caption', 'likes_count', 'comments_count', 'timestamp',
    'url', 'media_type', 'media_url', 'location_name', 'created_at',
  ]);
  await copyTable('engagement_metrics', [
    'id', 'profile_id', 'engagement_rate', 'posting_frequency', 'average_likes', 'average_comments',
    'best_performing_post_id', 'best_post_by_likes_id', 'best_post_by_comments_id',
    'best_post_by_engagement_id', 'created_at',
  ]);
  await copyTable(
    'search_history',
    ['id', 'username', 'result', 'status', 'error_message', 'timestamp', 'user_id'],
    (row) => ({
      ...row,
      // jsonb volta como objeto; o pg precisa de texto JSON para inserir.
      result: row.result == null ? null : JSON.stringify(row.result),
      user_id: row.user_id && userIds.has(String(row.user_id)) ? String(row.user_id) : null,
    })
  );

  await target.query('COMMIT');
  console.log('\nMigração concluída. Confira os dados no Neon antes de desligar o Supabase.');
} catch (error) {
  await target.query('ROLLBACK').catch(() => {});
  console.error('\nFalha na migração (nada foi gravado no Neon além do schema):', error);
  process.exitCode = 1;
} finally {
  await source.end();
  await target.end();
}
