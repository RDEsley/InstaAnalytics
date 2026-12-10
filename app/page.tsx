"use client"

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, BarChart3, CalendarClock, Hash, History, Info, PlayCircle, RotateCcw, Trophy } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

import InstagramForm from '@/components/InstagramForm';
import LoadingIndicator from '@/components/LoadingIndicator';
import AnalysisResults from '@/components/AnalysisResults';
import SearchHistory from '@/components/SearchHistory';
import Header from '@/components/Header';
import AuthGuard from '@/components/AuthGuard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AnalysisResult, SearchHistoryFilters, SearchHistoryEntry } from '@/lib/types';
import { getSearchHistory, clearSearchHistory } from '@/lib/history';
import { analyzeInstagramProfile } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { addGuestHistoryEntry, clearGuestHistory, getGuestHistory } from '@/lib/guest';
import { cn } from '@/lib/utils';
import { buildDemoAnalysis } from '@/lib/demo';

const FEATURES = [
  { icon: Trophy, title: 'Ranking de posts', text: 'Todos os posts recentes ordenados do melhor para o pior.' },
  { icon: CalendarClock, title: 'Melhor dia e horário', text: 'Quando o público mais interage com o perfil.' },
  { icon: Hash, title: 'Hashtags e formatos', text: 'O que rende mais: Reels, carrossel ou foto.' },
  { icon: BarChart3, title: 'Exporte os dados', text: 'Baixe o ranking em CSV ou a análise em JSON.' },
];

export default function Home() {
  const { user, isGuest } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentUsername, setCurrentUsername] = useState<string>();
  const [startTime, setStartTime] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<{ message: string; username: string } | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>([]);
  const [recent, setRecent] = useState<SearchHistoryEntry[] | null>(null);
  const [totalHistoryPages, setTotalHistoryPages] = useState(1);
  const [historyFilters, setHistoryFilters] = useState<SearchHistoryFilters>({
    page: 1,
    limit: 5,
    orderBy: 'timestamp',
    orderDirection: 'desc',
  });
  const abortRef = useRef<AbortController | null>(null);

  const fetchHistory = useCallback(
    async (filters: SearchHistoryFilters) => (isGuest ? getGuestHistory(filters) : getSearchHistory(filters)),
    [isGuest]
  );

  const loadSearchHistory = useCallback(
    async (filters: SearchHistoryFilters) => {
      const [{ entries, total }, latest] = await Promise.all([
        fetchHistory(filters),
        fetchHistory({ page: 1, limit: 5, orderBy: 'timestamp', orderDirection: 'desc' }),
      ]);
      setSearchHistory(entries);
      setTotalHistoryPages(Math.max(1, Math.ceil(total / filters.limit)));
      setRecent(latest.entries);
    },
    [fetchHistory]
  );

  useEffect(() => {
    if (user || isGuest) loadSearchHistory(historyFilters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isGuest]);

  // Cancela uma análise em andamento se o usuário sair da página.
  useEffect(() => () => abortRef.current?.abort(), []);

  const runAnalysis = async (username: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setCurrentUsername(username);
    setIsAnalyzing(true);
    setStartTime(Date.now());
    setError(null);
    setAnalysisResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const response = await analyzeInstagramProfile({ username }, controller.signal);
    if (controller.signal.aborted) return;
    setIsAnalyzing(false);

    if (response.success && response.data) {
      setAnalysisResult(response.data);
      if (isGuest) addGuestHistoryEntry(response.data);
      toast.success(`Análise de @${response.data.profile.username} concluída`);
    } else {
      setError({ message: response.message || 'Falha ao analisar o perfil.', username });
    }
    loadSearchHistory(historyFilters);
  };

  const handleHistoryClick = (entry: SearchHistoryEntry) => {
    if (entry.result && entry.status === 'success') {
      setAnalysisResult(entry.result);
      setError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      runAnalysis(entry.username);
    }
  };

  const handleClearHistory = async () => {
    const ok = isGuest ? (clearGuestHistory(), true) : await clearSearchHistory();
    if (ok) {
      setSearchHistory([]);
      setRecent([]);
      setTotalHistoryPages(1);
      toast.success('Histórico apagado');
    } else {
      toast.error('Não foi possível apagar o histórico');
    }
  };

  const handleHistoryFiltersChange = (newFilters: SearchHistoryFilters) => {
    setHistoryFilters(newFilters);
    loadSearchHistory(newFilters);
  };

  const firstName = isGuest ? 'visitante' : user?.name?.split(' ')[0] || '';

  return (
    <AuthGuard requireAuth={true} allowGuest>
      <div className="dashboard-background relative min-h-screen">
        <div className="bg-grid absolute inset-0" aria-hidden="true" />
        <div className="relative z-10">
          <Header />

          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
              <section className="lg:col-span-3" aria-live="polite">
                <AnimatePresence mode="wait">
                  {analysisResult ? (
                    <motion.div key="results" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
                      <AnalysisResults
                        data={analysisResult}
                        onReset={() => setAnalysisResult(null)}
                        onReanalyze={runAnalysis}
                      />
                    </motion.div>
                  ) : (
                    <motion.div key="search" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="space-y-6">
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-pink-600">Olá{firstName ? `, ${firstName}` : ''} 👋</p>
                        <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                          Descubra o que <span className="text-gradient-brand">funciona</span> em qualquer perfil
                        </h1>
                        <p className="max-w-2xl text-gray-600">
                          Digite um perfil público do Instagram e veja engajamento, ranking dos posts, melhor dia para postar e muito mais.
                        </p>
                      </div>

                      <InstagramForm onSubmit={runAnalysis} isLoading={isAnalyzing} />

                      {!isAnalyzing && (
                        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
                          <span>Sem ideia de perfil?</span>
                          <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full bg-white/80"
                            onClick={() => {
                              setError(null);
                              setAnalysisResult(buildDemoAnalysis());
                            }}
                          >
                            <PlayCircle className="mr-1.5 h-4 w-4 text-pink-500" /> Ver análise de exemplo
                          </Button>
                          <span className="text-xs text-gray-500">(perfil fictício, não gasta créditos)</span>
                        </div>
                      )}

                      {error && !isAnalyzing && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                          <Alert variant="destructive" className="bg-white/90">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Não foi possível analisar @{error.username}</AlertTitle>
                            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
                              <span>{error.message}</span>
                              <Button size="sm" variant="outline" onClick={() => runAnalysis(error.username)}>
                                <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Tentar de novo
                              </Button>
                            </AlertDescription>
                          </Alert>
                        </motion.div>
                      )}

                      {isAnalyzing ? (
                        <LoadingIndicator startTime={startTime} username={currentUsername} />
                      ) : (
                        <>
                          <div className="grid gap-4 sm:grid-cols-2">
                            {FEATURES.map(({ icon: Icon, title, text }) => (
                              <div key={title} className="glass-card flex gap-3 rounded-2xl border p-4">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-100 to-violet-100">
                                  <Icon className="h-5 w-5 text-pink-600" aria-hidden="true" />
                                </div>
                                <div>
                                  <p className="font-semibold text-gray-900">{title}</p>
                                  <p className="text-sm text-gray-600">{text}</p>
                                </div>
                              </div>
                            ))}
                          </div>

                          <Alert className="border-amber-200 bg-amber-50/90 text-amber-900 [&>svg]:text-amber-600">
                            <Info className="h-4 w-4" />
                            <AlertDescription className="text-sm">
                              Só perfis <strong>públicos</strong> podem ser analisados. Os dados vêm do Apify no plano gratuito,
                              então a coleta pode falhar quando os créditos do mês acabam.
                              {isGuest && (
                                <>
                                  {' '}No <strong>modo visitante</strong> são 3 análises por hora e o histórico fica só neste navegador.{' '}
                                  <a href="/register" className="font-semibold underline underline-offset-2">Crie uma conta</a> para salvar tudo.
                                </>
                              )}
                            </AlertDescription>
                          </Alert>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </section>

              <aside className="space-y-6 lg:col-span-1">
                <Card className="glass-card rounded-2xl lg:sticky lg:top-24">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <History className="h-4 w-4 text-pink-500" /> Pesquisas recentes
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {recent === null ? (
                      <div className="space-y-2" aria-hidden="true">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="shimmer h-12 rounded-lg" />
                        ))}
                      </div>
                    ) : recent.length > 0 ? (
                      <ul className="space-y-1">
                        {recent.map((entry) => (
                          <li key={entry.id}>
                            <button
                              type="button"
                              onClick={() => handleHistoryClick(entry)}
                              disabled={isAnalyzing}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition hover:bg-violet-50 disabled:opacity-50"
                              title={entry.status === 'success' ? 'Abrir análise' : 'Tentar de novo'}
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-medium">@{entry.username}</span>
                                <span className="block text-xs text-gray-500">
                                  {formatDistanceToNow(new Date(entry.timestamp), { locale: ptBR, addSuffix: true })}
                                </span>
                              </span>
                              <span
                                className={cn('h-2 w-2 shrink-0 rounded-full', entry.status === 'success' ? 'bg-emerald-500' : 'bg-red-500')}
                                aria-label={entry.status === 'success' ? 'Sucesso' : 'Falhou'}
                              />
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="py-6 text-center text-sm text-gray-500">
                        Suas análises aparecem aqui.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </aside>
            </div>

            {searchHistory.length > 0 && (
              <section className="mt-12">
                <h2 className="mb-6 text-2xl font-bold tracking-tight text-gray-900">Histórico completo</h2>
                <SearchHistory
                  entries={searchHistory}
                  filters={historyFilters}
                  onFiltersChange={handleHistoryFiltersChange}
                  totalPages={totalHistoryPages}
                  onEntryClick={handleHistoryClick}
                  onClearHistory={handleClearHistory}
                />
              </section>
            )}
          </main>

          <footer className="mx-auto max-w-7xl px-4 pb-8 pt-4 text-center text-xs text-gray-500 sm:px-6 lg:px-8">
            Projeto open source, sem vínculo com o Instagram ou a Meta.{' '}
            <a href="https://github.com/RDEsley/InstaAnalytics" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-gray-700">
              Código no GitHub
            </a>
          </footer>
        </div>
      </div>
    </AuthGuard>
  );
}
