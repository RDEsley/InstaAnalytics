"use client"

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  CalendarClock,
  Clock,
  Download,
  ExternalLink,
  EyeOff,
  FileJson,
  Hash,
  Heart,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  MessageCircle,
  RefreshCw,
  TrendingUp,
  Trophy,
  UserPlus,
  Users,
  Video,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { AnalysisResult } from '@/lib/types';
import {
  buildInsights,
  engagementRating,
  formatCompact,
  normalizeMediaType,
  rankPosts,
  RankedPost,
  RankingMetric,
} from '@/lib/analytics';
import { proxiedImage } from '@/lib/image';
import { downloadCsv, downloadJson } from '@/lib/export';
import { cn } from '@/lib/utils';
import { DEMO_USERNAME } from '@/lib/demo';

interface AnalysisResultsProps {
  data: AnalysisResult;
  onReset: () => void;
  onReanalyze?: (username: string) => void;
}

const nf = (n: number) => n.toLocaleString('pt-BR');

const TONE_CLASSES = {
  red: 'bg-red-100 text-red-700',
  amber: 'bg-amber-100 text-amber-800',
  emerald: 'bg-emerald-100 text-emerald-700',
  violet: 'bg-violet-100 text-violet-700',
} as const;

const RANK_METRICS: { value: RankingMetric; label: string }[] = [
  { value: 'engagement', label: 'Engajamento' },
  { value: 'likes', label: 'Curtidas' },
  { value: 'comments', label: 'Comentários' },
  { value: 'recent', label: 'Mais recentes' },
];

const MediaIcon = ({ type, className }: { type: string; className?: string }) => {
  const t = normalizeMediaType(type);
  const Icon = t === 'video' ? Video : t === 'sidecar' ? Layers : ImageIcon;
  return <Icon className={className} aria-hidden="true" />;
};

function PostThumb({ post, size = 'md' }: { post: { mediaUrl?: string; mediaType: string }; size?: 'sm' | 'md' | 'lg' }) {
  const [failed, setFailed] = useState(false);
  const src = proxiedImage(post.mediaUrl);
  const dims = size === 'sm' ? 'h-14 w-14' : size === 'lg' ? 'aspect-square w-full' : 'h-20 w-20';
  return (
    <div className={cn('relative shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-pink-100 to-violet-100', dims)}>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-violet-400">
          <MediaIcon type={post.mediaType} className="h-6 w-6" />
        </div>
      )}
      <span className="absolute right-1 top-1 rounded bg-black/50 p-0.5 text-white">
        <MediaIcon type={post.mediaType} className="h-3 w-3" />
      </span>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint }: { icon: typeof Users; label: string; value: string; hint?: string }) {
  return (
    <Card className="glass-card h-full rounded-2xl">
      <CardContent className="p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {label}
        </p>
        <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">{value}</p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function VsAverage({ value }: { value: number }) {
  if (!Number.isFinite(value) || value === 0) return <span className="text-xs text-muted-foreground">na média</span>;
  const up = value > 0;
  return (
    <span className={cn('inline-flex items-center text-xs font-medium tabular-nums', up ? 'text-emerald-600' : 'text-red-600')}>
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {up ? '+' : ''}
      {value.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}% vs. média
    </span>
  );
}

function PostMeta({ post }: { post: RankedPost }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm tabular-nums">
      <span className="flex items-center gap-1" title={post.likesHidden ? 'Curtidas ocultas pelo autor' : 'Curtidas'}>
        {post.likesHidden ? <EyeOff className="h-4 w-4 text-gray-400" /> : <Heart className="h-4 w-4 text-pink-500" />}
        {post.likesHidden ? 'oculto' : nf(post.likesCount)}
      </span>
      <span className="flex items-center gap-1" title="Comentários">
        <MessageCircle className="h-4 w-4 text-violet-500" />
        {nf(post.commentsCount)}
      </span>
      <span className="text-xs text-muted-foreground">
        {format(new Date(post.timestamp), "d 'de' MMM yyyy", { locale: ptBR })}
      </span>
    </div>
  );
}

const chartTooltipStyle = {
  borderRadius: 12,
  border: '1px solid rgba(0,0,0,0.06)',
  boxShadow: '0 8px 24px rgba(80,40,120,0.12)',
  fontSize: 12,
};

export default function AnalysisResults({ data, onReset, onReanalyze }: AnalysisResultsProps) {
  const { profile, posts, engagementMetrics, timestamp } = data;
  const [metric, setMetric] = useState<RankingMetric>('engagement');
  const [showAll, setShowAll] = useState(false);

  // Insights calculados no navegador: funcionam também para análises antigas do histórico.
  const insights = useMemo(() => buildInsights(posts, profile.followersCount), [posts, profile.followersCount]);
  const ranking = useMemo(() => rankPosts(posts, profile.followersCount, metric), [posts, profile.followersCount, metric]);
  const rating = engagementRating(engagementMetrics.engagementRate, profile.followersCount);
  const avatar = proxiedImage(profile.profilePicUrl);
  const analyzedAt = new Date(timestamp);
  const isDemo = profile.username === DEMO_USERNAME;
  const visibleRanking = showAll ? ranking : ranking.slice(0, 10);

  const podium = [
    { title: 'Maior engajamento', icon: Trophy, post: insights.ranked[0] },
    {
      title: 'Mais curtidas',
      icon: Heart,
      post: rankPosts(posts, profile.followersCount, 'likes')[0],
    },
    {
      title: 'Mais comentários',
      icon: MessageCircle,
      post: rankPosts(posts, profile.followersCount, 'comments')[0],
    },
  ].filter((x): x is { title: string; icon: typeof Trophy; post: RankedPost } => Boolean(x.post));

  const timelineData = insights.timeline.map((p) => ({
    ...p,
    label: format(new Date(p.date), 'dd/MM', { locale: ptBR }),
  }));

  const tips: string[] = [];
  if (insights.bestWeekday && insights.weekdays.filter((w) => w.posts > 0).length > 2) {
    tips.push(`Posts de ${insights.bestWeekday.label.toLowerCase()} têm o maior engajamento médio (${formatCompact(insights.bestWeekday.avgEngagement)}).`);
  }
  if (insights.bestHour) {
    tips.push(`O horário com melhor resultado é por volta das ${String(insights.bestHour.hour).padStart(2, '0')}h (seu fuso).`);
  }
  if (insights.mediaTypes.length > 1) {
    const [best, ...rest] = insights.mediaTypes;
    const worst = rest[rest.length - 1];
    if (worst && worst.avgEngagement > 0) {
      const ratio = best.avgEngagement / worst.avgEngagement;
      if (ratio >= 1.2) tips.push(`${best.label} rende ${ratio.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}× mais engajamento que ${worst.label.toLowerCase()}.`);
    }
  }
  if (insights.consistency === 'baixa') {
    tips.push('A frequência de publicação é irregular. Um calendário fixo costuma estabilizar o alcance.');
  }
  if (insights.postsPerWeek > 0 && insights.postsPerWeek < 1) {
    tips.push('Menos de um post por semana. Perfis que publicam com mais frequência tendem a manter o público ativo.');
  }

  const handleExport = (kind: 'csv' | 'json') => {
    try {
      if (kind === 'csv') downloadCsv(data);
      else downloadJson(data);
      toast.success(`Arquivo ${kind.toUpperCase()} baixado`);
    } catch {
      toast.error('Não foi possível exportar');
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="w-full space-y-6">
      {/* Barra de ações */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onReset} className="-ml-2">
          <ArrowLeft className="mr-1 h-4 w-4" /> Nova análise
        </Button>
        <div className="flex flex-wrap gap-2">
          {onReanalyze && !isDemo && (
            <Button variant="outline" size="sm" onClick={() => onReanalyze(profile.username)}>
              <RefreshCw className="mr-1.5 h-4 w-4" /> Atualizar
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Download className="mr-1.5 h-4 w-4" /> Exportar
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport('csv')}>
                <Download className="mr-2 h-4 w-4" /> Ranking de posts (CSV)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('json')}>
                <FileJson className="mr-2 h-4 w-4" /> Análise completa (JSON)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Perfil */}
      <Card className="glass-card overflow-hidden rounded-2xl">
        <div className="h-20 bg-gradient-brand opacity-90" />
        <CardContent className="pb-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
            <Avatar className="-mt-12 h-24 w-24 border-4 border-white shadow-lg">
              {avatar && <AvatarImage src={avatar} alt={`Foto de @${profile.username}`} />}
              <AvatarFallback className="bg-gradient-brand text-2xl text-white">
                {profile.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="flex items-center justify-center gap-1.5 text-2xl font-bold text-gray-900 sm:justify-start">
                @{profile.username}
                {profile.isVerified && <BadgeCheck className="h-5 w-5 text-sky-500" aria-label="Verificado" />}
              </h2>
              {profile.fullName && <p className="text-muted-foreground">{profile.fullName}</p>}
            </div>
            {isDemo ? (
              <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Exemplo fictício</Badge>
            ) : (
            <Button asChild variant="outline" size="sm">
              <a href={`https://www.instagram.com/${encodeURIComponent(profile.username)}/`} target="_blank" rel="noopener noreferrer">
                Ver no Instagram <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
            )}
          </div>
          {profile.biography && (
            <p className="mt-4 whitespace-pre-line text-sm text-gray-700 line-clamp-3">{profile.biography}</p>
          )}
        </CardContent>
      </Card>

      {/* Números principais */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard icon={Users} label="Seguidores" value={formatCompact(profile.followersCount)} hint={nf(profile.followersCount)} />
        <StatCard icon={UserPlus} label="Seguindo" value={formatCompact(profile.followingCount)} hint={nf(profile.followingCount)} />
        <StatCard icon={ImageIcon} label="Publicações" value={formatCompact(profile.postsCount)} hint={`${posts.length} analisadas`} />
        <Card className="glass-card h-full rounded-2xl">
          <CardContent className="p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              <TrendingUp className="h-3.5 w-3.5" /> Engajamento
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">
              {engagementMetrics.engagementRate.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%
            </p>
            <span className={cn('mt-0.5 inline-block rounded-full px-2 py-0.5 text-xs font-medium', TONE_CLASSES[rating.tone])} title={rating.hint}>
              {rating.label}
            </span>
          </CardContent>
        </Card>
      </div>

      {posts.length === 0 ? (
        <Card className="glass-card rounded-2xl">
          <CardContent className="py-10 text-center text-muted-foreground">
            Nenhum post público foi encontrado para este perfil.
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="h-auto flex-wrap rounded-full bg-white/70 p-1 backdrop-blur">
            <TabsTrigger value="overview" className="rounded-full px-4">Visão geral</TabsTrigger>
            <TabsTrigger value="ranking" className="rounded-full px-4">Ranking de posts</TabsTrigger>
            <TabsTrigger value="insights" className="rounded-full px-4">Insights</TabsTrigger>
          </TabsList>

          {/* VISÃO GERAL */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              {podium.map(({ title, icon: Icon, post }) => (
                <a
                  key={title}
                  href={post.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group glass-card flex flex-col gap-3 rounded-2xl border p-4 transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                    <Icon className="h-4 w-4 text-pink-500" /> {title}
                  </p>
                  <PostThumb post={post} size="lg" />
                  <p className="text-sm text-gray-700 line-clamp-2">{post.caption || 'Sem legenda'}</p>
                  <PostMeta post={post} />
                </a>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-4">
              <StatCard icon={Heart} label="Média de curtidas" value={formatCompact(engagementMetrics.averageLikes)} />
              <StatCard icon={MessageCircle} label="Média de comentários" value={formatCompact(engagementMetrics.averageComments)} />
              <StatCard icon={CalendarClock} label="Posts por semana" value={insights.postsPerWeek.toLocaleString('pt-BR')} hint={`em ${insights.periodDays} dias`} />
              <StatCard
                icon={Users}
                label="Seguidores / seguindo"
                value={profile.followingCount > 0 ? (profile.followersCount / profile.followingCount).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '∞'}
              />
            </div>

            <Card className="glass-card rounded-2xl">
              <CardHeader>
                <CardTitle className="text-lg">Engajamento ao longo do tempo</CardTitle>
                <CardDescription>Curtidas + comentários de cada post, do mais antigo ao mais recente</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timelineData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="eng" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#ec4899" stopOpacity={0.35} />
                          <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9e5f0" />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} minTickGap={16} />
                      <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} fontSize={12} width={48} />
                      <Tooltip
                        contentStyle={chartTooltipStyle}
                        formatter={(v: number, name) => [nf(v), name === 'engagement' ? 'Engajamento' : name]}
                      />
                      <Area type="monotone" dataKey="engagement" stroke="#db2777" strokeWidth={2} fill="url(#eng)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* RANKING */}
          <TabsContent value="ranking" className="space-y-4">
            <Card className="glass-card rounded-2xl">
              <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between space-y-0">
                <div>
                  <CardTitle className="text-lg">Ranking: do melhor para o pior</CardTitle>
                  <CardDescription>
                    {posts.length} posts · média de {formatCompact(insights.avgEngagement)} interações por post
                  </CardDescription>
                </div>
                <div className="flex flex-wrap gap-1 rounded-full bg-gray-100 p-1" role="radiogroup" aria-label="Ordenar ranking por">
                  {RANK_METRICS.map((m) => (
                    <button
                      key={m.value}
                      role="radio"
                      aria-checked={metric === m.value}
                      onClick={() => setMetric(m.value)}
                      className={cn(
                        'rounded-full px-3 py-1 text-xs font-medium transition',
                        metric === m.value ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                <ol className="divide-y divide-gray-100">
                  {visibleRanking.map((post) => (
                    <li key={post.id}>
                      <a
                        href={post.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="-mx-2 flex items-center gap-4 rounded-lg px-2 py-3 transition hover:bg-violet-50/60"
                      >
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums',
                            post.rank === 1 ? 'bg-gradient-brand text-white' : post.rank <= 3 ? 'bg-pink-100 text-pink-700' : 'bg-gray-100 text-gray-500'
                          )}
                        >
                          {post.rank}
                        </span>
                        <PostThumb post={post} size="sm" />
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="truncate text-sm text-gray-800">{post.caption || 'Sem legenda'}</p>
                          <PostMeta post={post} />
                        </div>
                        <div className="hidden text-right sm:block">
                          <p className="font-semibold tabular-nums text-gray-900">{nf(post.engagement)}</p>
                          <VsAverage value={post.vsAverage} />
                        </div>
                      </a>
                    </li>
                  ))}
                </ol>
                {ranking.length > 10 && (
                  <Button variant="ghost" className="mt-2 w-full" onClick={() => setShowAll((v) => !v)}>
                    {showAll ? 'Mostrar menos' : `Ver todos os ${ranking.length} posts`}
                  </Button>
                )}
                {insights.likesHiddenCount > 0 && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <EyeOff className="h-3.5 w-3.5" />
                    {insights.likesHiddenCount} post(s) com curtidas ocultas pelo autor: contam só os comentários.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* INSIGHTS */}
          <TabsContent value="insights" className="space-y-6">
            {tips.length > 0 && (
              <Card className="rounded-2xl border-violet-200 bg-gradient-to-br from-violet-50 to-pink-50">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Lightbulb className="h-5 w-5 text-amber-500" /> Recomendações
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="list-disc space-y-1.5 pl-5 text-sm text-gray-700">
                    {tips.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="glass-card rounded-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <CalendarClock className="h-5 w-5 text-pink-500" /> Melhor dia para postar
                  </CardTitle>
                  <CardDescription>Engajamento médio por dia da semana</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={insights.weekdays} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9e5f0" />
                        <XAxis dataKey="label" tickFormatter={(l: string) => l.slice(0, 3)} tickLine={false} axisLine={false} fontSize={12} />
                        <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} fontSize={12} width={44} />
                        <Tooltip
                          contentStyle={chartTooltipStyle}
                          cursor={{ fill: 'rgba(139,92,246,0.06)' }}
                          formatter={(v: number, _n, item) => [`${nf(v)} (${item.payload.posts} posts)`, 'Média']}
                        />
                        <Bar dataKey="avgEngagement" radius={[6, 6, 0, 0]}>
                          {insights.weekdays.map((w) => (
                            <Cell key={w.weekday} fill={w.weekday === insights.bestWeekday?.weekday ? '#db2777' : '#c4b5fd'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  {insights.bestHour && (
                    <p className="mt-3 flex items-center gap-1.5 text-sm text-gray-700">
                      <Clock className="h-4 w-4 text-violet-500" />
                      Melhor horário: <strong>{String(insights.bestHour.hour).padStart(2, '0')}h</strong>
                      <span className="text-muted-foreground">({insights.bestHour.posts} posts nesse horário)</span>
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="glass-card rounded-2xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Layers className="h-5 w-5 text-pink-500" /> Formato que mais engaja
                  </CardTitle>
                  <CardDescription>Engajamento médio por tipo de publicação</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {insights.mediaTypes.map((m, i) => {
                    const max = insights.mediaTypes[0]?.avgEngagement || 1;
                    return (
                      <div key={m.type} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-1.5 font-medium">
                            <MediaIcon type={m.type} className="h-4 w-4 text-gray-500" /> {m.label}
                            {i === 0 && insights.mediaTypes.length > 1 && <Badge className="ml-1 bg-pink-100 text-pink-700 hover:bg-pink-100">melhor</Badge>}
                          </span>
                          <span className="tabular-nums text-muted-foreground">
                            {formatCompact(m.avgEngagement)} · {m.posts} posts
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                          <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${(m.avgEngagement / max) * 100}%` }} />
                        </div>
                      </div>
                    );
                  })}
                  <div className="rounded-lg bg-gray-50 p-3 text-sm">
                    Consistência de publicação: <strong className="capitalize">{insights.consistency}</strong>
                    <span className="block text-xs text-muted-foreground">Baseada na regularidade do intervalo entre posts.</span>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="glass-card rounded-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Hash className="h-5 w-5 text-pink-500" /> Hashtags mais usadas
                </CardTitle>
                <CardDescription>Com o engajamento médio dos posts em que aparecem</CardDescription>
              </CardHeader>
              <CardContent>
                {insights.hashtags.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhuma hashtag nos posts analisados.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {insights.hashtags.map((h) => (
                      <span key={h.tag} className="rounded-full border border-violet-200 bg-white px-3 py-1 text-sm">
                        <span className="font-medium text-violet-700">{h.tag}</span>
                        <span className="ml-1.5 text-xs text-muted-foreground tabular-nums">
                          {h.posts}× · {formatCompact(h.avgEngagement)}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <p className="text-center text-xs text-muted-foreground" title={format(analyzedAt, 'PPPp', { locale: ptBR })}>
        Análise feita {formatDistanceToNow(analyzedAt, { locale: ptBR, addSuffix: true })} · baseada nos {posts.length} posts mais recentes
      </p>
    </motion.div>
  );
}
