"use client"

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertCircle, History, PlayCircle, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import InstagramForm from '@/components/InstagramForm';
import LoadingIndicator from '@/components/LoadingIndicator';
import AnalysisResults from '@/components/AnalysisResults';
import SearchHistory from '@/components/SearchHistory';
import Header from '@/components/Header';
import AuthGuard from '@/components/AuthGuard';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AnalysisResult, SearchHistoryFilters, SearchHistoryEntry } from '@/lib/types';
import { getSearchHistory, clearSearchHistory } from '@/lib/history';
import { analyzeInstagramProfile } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { addGuestHistoryEntry, clearGuestHistory, getGuestHistory } from '@/lib/guest';
import { cn } from '@/lib/utils';
import { buildDemoAnalysis } from '@/lib/demo';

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
  const [totalHistoryCount, setTotalHistoryCount] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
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
      setTotalHistoryCount(latest.total);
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

  const showHome = !analysisResult && !isAnalyzing;

  return (
    <AuthGuard requireAuth={true} allowGuest>
      <div className="dashboard-background relative min-h-screen">
        <div className="bg-grid absolute inset-0" aria-hidden="true" />
        <div className="relative z-10 flex min-h-screen flex-col">
          <Header />

          <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6" aria-live="polite">
            <AnimatePresence mode="wait">
              {analysisResult ? (
                <motion.div key="results" className="py-8" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}>
                  <AnalysisResults data={analysisResult} onReset={() => setAnalysisResult(null)} onReanalyze={runAnalysis} />
                </motion.div>
              ) : (
                <motion.div
                  key="search"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  className={cn('mx-auto max-w-2xl', isAnalyzing ? 'py-8' : 'pt-[14vh] pb-16')}
                >
                  {showHome && (
                    <div className="mb-10 text-center">
                      <h1 className="text-balance text-4xl font-semibold tracking-tight text-gray-900 sm:text-6xl">
                        O que <span className="text-gradient-brand">funciona</span>
                        <br className="hidden sm:block" /> em qualquer perfil.
                      </h1>
                      <p className="mx-auto mt-4 max-w-md text-gray-500">
                        Ranking de posts, engajamento e o melhor momento para publicar.
                      </p>
                    </div>
                  )}

                  <InstagramForm onSubmit={runAnalysis} isLoading={isAnalyzing} />

                  {error && !isAnalyzing && (
                    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                      <Alert variant="destructive" className="rounded-2xl bg-white/90">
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

                  {isAnalyzing && (
                    <div className="mt-8">
                      <LoadingIndicator startTime={startTime} username={currentUsername} />
                    </div>
                  )}

                  {showHome && (
                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                      {recent === null ? (
                        Array.from({ length: 3 }).map((_, i) => <div key={i} className="shimmer h-8 w-24 rounded-full" />)
                      ) : (
                        <>
                          {recent.slice(0, 4).map((entry) => (
                            <button
                              key={entry.id}
                              type="button"
                              onClick={() => handleHistoryClick(entry)}
                              title={entry.status === 'success' ? 'Abrir análise salva' : 'Tentar de novo'}
                              className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/60 px-3 py-1.5 text-sm text-gray-700 backdrop-blur transition hover:bg-white hover:text-gray-900"
                            >
                              <span className={cn('h-1.5 w-1.5 rounded-full', entry.status === 'success' ? 'bg-emerald-500' : 'bg-red-400')} aria-hidden="true" />
                              @{entry.username}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => {
                              setError(null);
                              setAnalysisResult(buildDemoAnalysis());
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-gray-500 transition hover:text-gray-900"
                          >
                            <PlayCircle className="h-4 w-4" aria-hidden="true" /> Ver um exemplo
                          </button>
                        </>
                      )}
                    </div>
                  )}

                  {showHome && totalHistoryCount > 4 && (
                    <div className="mt-3 text-center">
                      <button
                        type="button"
                        onClick={() => setShowHistory((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs text-gray-500 underline-offset-4 hover:text-gray-800 hover:underline"
                      >
                        <History className="h-3.5 w-3.5" aria-hidden="true" />
                        {showHistory ? 'Ocultar histórico' : 'Ver histórico completo'}
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {showHome && showHistory && searchHistory.length > 0 && (
              <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="pb-16">
                <SearchHistory
                  entries={searchHistory}
                  filters={historyFilters}
                  onFiltersChange={handleHistoryFiltersChange}
                  totalPages={totalHistoryPages}
                  onEntryClick={handleHistoryClick}
                  onClearHistory={handleClearHistory}
                />
              </motion.section>
            )}
          </main>

          <footer className="px-4 pb-6 text-center text-xs text-gray-400">
            Apenas perfis públicos
            {isGuest && (
              <>
                {' · '}Visitante: 3 análises/hora ·{' '}
                <a href="/register" className="text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline">criar conta</a>
              </>
            )}
            {' · '}
            <a href="/apoiar" className="text-gray-500 underline-offset-2 hover:text-pink-600 hover:underline">
              Apoiar o projeto ♥
            </a>
            {' · '}
            <a href="https://github.com/RDEsley/InstaAnalytics" target="_blank" rel="noopener noreferrer" className="text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline">
              GitHub
            </a>
          </footer>
        </div>
      </div>
    </AuthGuard>
  );
}
