// lib/analytics.ts
// Cálculos puros sobre os posts: ranking, frequência, melhores dias/horários,
// hashtags e tipos de mídia. Rodam no servidor (ao analisar) e no navegador
// (para análises antigas do histórico que não traziam estes campos).
import { InstagramPost } from './types';

export type RankingMetric = 'engagement' | 'likes' | 'comments' | 'recent';

export interface RankedPost extends InstagramPost {
  rank: number;
  engagement: number;
  /** Engajamento do post em relação aos seguidores, em %. */
  engagementRate: number;
  /** Quanto o post ficou acima (+) ou abaixo (-) da média, em %. */
  vsAverage: number;
}

export interface WeekdayStat {
  weekday: number; // 0 = domingo
  label: string;
  posts: number;
  avgEngagement: number;
}

export interface HashtagStat {
  tag: string;
  posts: number;
  avgEngagement: number;
}

export interface MediaTypeStat {
  type: string;
  label: string;
  posts: number;
  avgEngagement: number;
}

export interface ProfileInsights {
  ranked: RankedPost[];
  totalEngagement: number;
  avgEngagement: number;
  medianEngagement: number;
  postsPerWeek: number;
  /** Período coberto pelos posts analisados, em dias. */
  periodDays: number;
  likesHiddenCount: number;
  weekdays: WeekdayStat[];
  bestWeekday?: WeekdayStat;
  bestHour?: { hour: number; avgEngagement: number; posts: number };
  hashtags: HashtagStat[];
  mediaTypes: MediaTypeStat[];
  timeline: { date: string; likes: number; comments: number; engagement: number }[];
  consistency: 'alta' | 'média' | 'baixa' | 'indefinida';
}

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const MEDIA_LABELS: Record<string, string> = {
  image: 'Foto',
  video: 'Vídeo / Reels',
  sidecar: 'Carrossel',
};

export const normalizeMediaType = (raw: string | undefined): string => {
  const value = String(raw ?? '').toLowerCase();
  if (value.includes('video') || value.includes('reel') || value.includes('clip')) return 'video';
  if (value.includes('sidecar') || value.includes('carousel') || value.includes('album')) return 'sidecar';
  return 'image';
};

/** O Instagram devolve -1 quando as curtidas estão ocultas. */
export const safeCount = (value: unknown): number => {
  const n = typeof value === 'number' ? value : parseInt(String(value ?? 0), 10);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};

export const extractHashtags = (caption: string): string[] => {
  const matches = caption.match(/#[\p{L}\p{N}_]+/gu) ?? [];
  return Array.from(new Set(matches.map((tag) => tag.toLowerCase())));
};

export const postEngagement = (post: Pick<InstagramPost, 'likesCount' | 'commentsCount'>) =>
  safeCount(post.likesCount) + safeCount(post.commentsCount);

const median = (values: number[]): number => {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const round = (value: number, digits = 2) => {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
};

const validDate = (iso: string): Date | null => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Ordena do melhor para o pior pela métrica escolhida (empates: o mais recente primeiro). */
export const rankPosts = (
  posts: InstagramPost[],
  followers: number,
  metric: RankingMetric = 'engagement'
): RankedPost[] => {
  const avg = posts.length ? posts.reduce((s, p) => s + postEngagement(p), 0) / posts.length : 0;
  const score = (p: InstagramPost) => {
    switch (metric) {
      case 'likes':
        return safeCount(p.likesCount);
      case 'comments':
        return safeCount(p.commentsCount);
      case 'recent':
        return validDate(p.timestamp)?.getTime() ?? 0;
      default:
        return postEngagement(p);
    }
  };

  return [...posts]
    .sort((a, b) => {
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return (validDate(b.timestamp)?.getTime() ?? 0) - (validDate(a.timestamp)?.getTime() ?? 0);
    })
    .map((post, index) => {
      const engagement = postEngagement(post);
      return {
        ...post,
        rank: index + 1,
        engagement,
        engagementRate: followers > 0 ? round((engagement / followers) * 100) : 0,
        vsAverage: avg > 0 ? round(((engagement - avg) / avg) * 100, 1) : 0,
      };
    });
};

/** Posts por semana considerando o intervalo real entre o post mais antigo e hoje. */
export const postsPerWeek = (posts: InstagramPost[], now: Date = new Date()): { perWeek: number; days: number } => {
  const times = posts
    .map((p) => validDate(p.timestamp)?.getTime())
    .filter((t): t is number => typeof t === 'number');
  if (times.length === 0) return { perWeek: 0, days: 0 };
  const oldest = Math.min(...times);
  const days = Math.max(1, (now.getTime() - oldest) / 86_400_000);
  return { perWeek: round((times.length / days) * 7, 1), days: Math.round(days) };
};

export const buildInsights = (posts: InstagramPost[], followers: number, now: Date = new Date()): ProfileInsights => {
  const ranked = rankPosts(posts, followers, 'engagement');
  const engagements = ranked.map((p) => p.engagement);
  const totalEngagement = engagements.reduce((s, v) => s + v, 0);
  const avgEngagement = posts.length ? totalEngagement / posts.length : 0;
  const { perWeek, days } = postsPerWeek(posts, now);

  // Dias da semana e horários
  const weekdayAcc = WEEKDAYS.map(() => ({ posts: 0, total: 0 }));
  const hourAcc = new Map<number, { posts: number; total: number }>();
  for (const post of ranked) {
    const d = validDate(post.timestamp);
    if (!d) continue;
    weekdayAcc[d.getDay()].posts += 1;
    weekdayAcc[d.getDay()].total += post.engagement;
    const h = hourAcc.get(d.getHours()) ?? { posts: 0, total: 0 };
    h.posts += 1;
    h.total += post.engagement;
    hourAcc.set(d.getHours(), h);
  }
  const weekdays: WeekdayStat[] = weekdayAcc.map((w, weekday) => ({
    weekday,
    label: WEEKDAYS[weekday],
    posts: w.posts,
    avgEngagement: w.posts ? Math.round(w.total / w.posts) : 0,
  }));
  const bestWeekday = weekdays
    .filter((w) => w.posts > 0)
    .sort((a, b) => b.avgEngagement - a.avgEngagement)[0];
  const bestHourEntry = Array.from(hourAcc.entries()).sort(
    (a, b) => b[1].total / b[1].posts - a[1].total / a[1].posts
  )[0];

  // Hashtags
  const tagAcc = new Map<string, { posts: number; total: number }>();
  for (const post of ranked) {
    for (const tag of extractHashtags(post.caption || '')) {
      const t = tagAcc.get(tag) ?? { posts: 0, total: 0 };
      t.posts += 1;
      t.total += post.engagement;
      tagAcc.set(tag, t);
    }
  }
  const hashtags: HashtagStat[] = Array.from(tagAcc.entries())
    .map(([tag, t]) => ({ tag, posts: t.posts, avgEngagement: Math.round(t.total / t.posts) }))
    .sort((a, b) => b.posts - a.posts || b.avgEngagement - a.avgEngagement)
    .slice(0, 12);

  // Tipos de mídia
  const typeAcc = new Map<string, { posts: number; total: number }>();
  for (const post of ranked) {
    const type = normalizeMediaType(post.mediaType);
    const t = typeAcc.get(type) ?? { posts: 0, total: 0 };
    t.posts += 1;
    t.total += post.engagement;
    typeAcc.set(type, t);
  }
  const mediaTypes: MediaTypeStat[] = Array.from(typeAcc.entries())
    .map(([type, t]) => ({
      type,
      label: MEDIA_LABELS[type] ?? type,
      posts: t.posts,
      avgEngagement: Math.round(t.total / t.posts),
    }))
    .sort((a, b) => b.avgEngagement - a.avgEngagement);

  // Linha do tempo (mais antigo → mais recente)
  const timeline = [...posts]
    .filter((p) => validDate(p.timestamp))
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    .map((p) => ({
      date: p.timestamp,
      likes: safeCount(p.likesCount),
      comments: safeCount(p.commentsCount),
      engagement: postEngagement(p),
    }));

  // Consistência: coeficiente de variação dos intervalos entre posts
  let consistency: ProfileInsights['consistency'] = 'indefinida';
  if (timeline.length >= 4) {
    const gaps = timeline
      .slice(1)
      .map((p, i) => new Date(p.date).getTime() - new Date(timeline[i].date).getTime());
    const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
    const sd = Math.sqrt(gaps.reduce((s, g) => s + (g - mean) ** 2, 0) / gaps.length);
    const cv = mean > 0 ? sd / mean : 0;
    consistency = cv < 0.6 ? 'alta' : cv < 1.2 ? 'média' : 'baixa';
  }

  return {
    ranked,
    totalEngagement,
    avgEngagement: Math.round(avgEngagement),
    medianEngagement: Math.round(median(engagements)),
    postsPerWeek: perWeek,
    periodDays: days,
    likesHiddenCount: posts.filter((p) => p.likesHidden).length,
    weekdays,
    bestWeekday,
    bestHour: bestHourEntry
      ? {
          hour: bestHourEntry[0],
          posts: bestHourEntry[1].posts,
          avgEngagement: Math.round(bestHourEntry[1].total / bestHourEntry[1].posts),
        }
      : undefined,
    hashtags,
    mediaTypes,
    timeline,
    consistency,
  };
};

/** Faixas de referência de mercado para taxa de engajamento por seguidores. */
export const engagementRating = (rate: number, followers: number) => {
  // Perfis grandes naturalmente têm taxas menores.
  const scale = followers > 1_000_000 ? 0.5 : followers > 100_000 ? 0.75 : 1;
  const r = rate / scale;
  if (r < 1) return { label: 'Baixo', tone: 'red' as const, hint: 'Abaixo da média do mercado' };
  if (r < 3) return { label: 'Médio', tone: 'amber' as const, hint: 'Dentro da média do mercado' };
  if (r < 6) return { label: 'Bom', tone: 'emerald' as const, hint: 'Acima da média do mercado' };
  return { label: 'Excelente', tone: 'violet' as const, hint: 'Muito acima da média do mercado' };
};

/** 9.876 → "9.876"; 12.300 → "12,3 mil"; 1.250.000 → "1,3 mi". */
export const formatCompact = (value: number) =>
  Math.abs(value) < 10_000
    ? Math.round(value).toLocaleString('pt-BR')
    : new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
