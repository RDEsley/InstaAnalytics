"use client"

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { AlertCircle, Check, CheckCircle2, Info, Search, XCircle } from 'lucide-react';

import InstagramForm from '@/components/InstagramForm';
import LoadingIndicator from '@/components/LoadingIndicator';
import AnalysisResults from '@/components/AnalysisResults';
import SearchHistory from '@/components/SearchHistory';
import Header from '@/components/Header';
import AuthGuard from '@/components/AuthGuard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AnalysisResult, SearchHistoryFilters, SearchHistoryEntry } from '@/lib/types';
import { getSearchHistory, clearSearchHistory, storeFailedSearch } from '@/lib/history';
import { useAuth } from '@/hooks/useAuth';
import { addGuestHistoryEntry, clearGuestHistory, getGuestHistory } from '@/lib/guest';

export default function Home() {
  const { user, isGuest } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryEntry[]>([]);
  const [totalHistoryPages, setTotalHistoryPages] = useState(1);
  const [historyFilters, setHistoryFilters] = useState<SearchHistoryFilters>({
    page: 1,
    limit: 5,
    orderBy: 'timestamp',
    orderDirection: 'desc'
  });

  const handleAnalysisStart = () => {
    setIsAnalyzing(true);
    setStartTime(Date.now());
    setError(null);
  };

  const handleAnalysisComplete = (data: AnalysisResult) => {
    setIsAnalyzing(false);
    setAnalysisResult(data);
    if (isGuest) addGuestHistoryEntry(data);
    loadSearchHistory(historyFilters);
  };

  const handleError = async (errorMessage: string, username?: string) => {
    setIsAnalyzing(false);
    setError(errorMessage);
    setAnalysisResult(null);
    
    // Store failed search in history if username is provided
    if (username && !isGuest) {
      await storeFailedSearch(username, errorMessage);
      loadSearchHistory(historyFilters);
    }
  };

  const handleReset = () => {
    setAnalysisResult(null);
    setError(null);
  };

  const handleHistoryClick = (entry: SearchHistoryEntry) => {
    if (entry.result && entry.status === 'success') {
      setAnalysisResult(entry.result);
      setError(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleClearHistory = async () => {
    if (isGuest) clearGuestHistory();
    const success = isGuest || (await clearSearchHistory());
    if (success) {
      setSearchHistory([]);
      setTotalHistoryPages(1);
    }
  };

  const loadSearchHistory = async (filters: SearchHistoryFilters) => {
    try {
      const { entries, total } = isGuest ? getGuestHistory(filters) : await getSearchHistory(filters);
      setSearchHistory(entries);
      setTotalHistoryPages(Math.ceil(total / filters.limit));
    } catch (error) {
      console.error('Error loading search history:', error);
    }
  };

  const handleHistoryFiltersChange = (newFilters: SearchHistoryFilters) => {
    setHistoryFilters(newFilters);
    loadSearchHistory(newFilters);
  };

  // Load initial search history
  useEffect(() => {
    if (user || isGuest) {
      loadSearchHistory(historyFilters);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isGuest]);

  const getUserDisplayName = () => {
    if (isGuest) return 'Visitante';
    return user?.name?.split(' ')[0] || 'Usuário';
  };

  const recentHistory = searchHistory.slice(0, 3);

  return (
    <AuthGuard requireAuth={true} allowGuest>
      <div className="min-h-screen relative dashboard-background">
        {/* Background Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-200/50 via-slate-300/50 to-slate-400/50" aria-hidden="true"></div>

        {/* Content */}
        <div className="relative z-10">
          <Header />

          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              {/* Main Content */}
              <div className="lg:col-span-3">
                <AnimatePresence mode="wait">
                  {!analysisResult ? (
                    <motion.div
                      key="welcome-section"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className="space-y-6"
                    >
                      {/* Busca em destaque, sobre um painel claro para o texto não depender do papel de parede */}
                      <section
                        aria-labelledby="welcome-title"
                        className="rounded-2xl border border-white/60 bg-white/90 p-6 shadow-sm backdrop-blur-md sm:p-8"
                      >
                        <div className="mb-6 text-center">
                          <h1 id="welcome-title" className="text-3xl font-bold text-gray-900 mb-2">
                            Bem-vindo, {getUserDisplayName()}!
                          </h1>
                          <p className="text-gray-700">
                            Digite um nome de usuário do Instagram para obter análises detalhadas e insights
                          </p>
                        </div>

                        <InstagramForm
                          onAnalysisStart={handleAnalysisStart}
                          onAnalysisComplete={handleAnalysisComplete}
                          onError={handleError}
                        />

                        {/* Error Alert */}
                        {error && (
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -20 }}
                            className="mx-auto mt-6 max-w-2xl"
                          >
                            <Alert variant="destructive" className="bg-red-50">
                              <AlertCircle className="h-4 w-4" />
                              <AlertDescription className="text-red-800">{error}</AlertDescription>
                            </Alert>
                          </motion.div>
                        )}

                        {/* Loading Indicator */}
                        {isAnalyzing && (
                          <div className="mx-auto mt-6 max-w-2xl">
                            <LoadingIndicator startTime={startTime} />
                          </div>
                        )}
                      </section>

                      {/* Prototype Notice */}
                      <Alert className="border-amber-200 bg-amber-50 text-amber-900 [&>svg]:text-amber-700">
                        <Info className="h-4 w-4" />
                        <AlertDescription>
                          <strong>Projeto em fase de testes.</strong> O perfil precisa ser <strong>público</strong> (não privado) para a análise funcionar. Este protótipo utiliza a versão gratuita do Apify, com tokens limitados e poucos usos por mês. A análise pode não funcionar quando os créditos estiverem esgotados.
                        </AlertDescription>
                      </Alert>

                      {isGuest && (
                        <Alert className="border-teal-200 bg-teal-50 text-teal-900 [&>svg]:text-teal-700">
                          <Info className="h-4 w-4" />
                          <AlertDescription>
                            <strong>Você está no modo visitante.</strong> As análises ficam salvas apenas neste navegador e há um limite menor de pesquisas por hora.{' '}
                            <Link href="/register" className="font-semibold underline underline-offset-2 hover:text-teal-950">Crie uma conta</Link> para guardar seu histórico.
                          </AlertDescription>
                        </Alert>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div
                      key="results-section"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                    >
                      <AnalysisResults 
                        data={analysisResult} 
                        onReset={handleReset}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Sidebar */}
              <aside className="lg:col-span-1 space-y-6" aria-label="Histórico recente e planos">
                {/* Search History */}
                <Card className="bg-white/90 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">Histórico de Pesquisas</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {recentHistory.length > 0 ? (
                      <div className="space-y-3">
                        <ul className="space-y-3">
                          {recentHistory.map((entry) => {
                            const ok = entry.status === 'success';
                            return (
                              <li key={entry.id}>
                                <button
                                  type="button"
                                  onClick={() => handleHistoryClick(entry)}
                                  disabled={!ok}
                                  className="flex w-full items-center justify-between rounded-lg bg-gray-50 p-3 text-left transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed"
                                  aria-label={`@${entry.username}, ${ok ? 'abrir análise' : 'análise com erro'}`}
                                >
                                  <span>
                                    <span className="block font-medium text-sm text-gray-900">@{entry.username}</span>
                                    <span className="block text-xs text-gray-600">
                                      {new Date(entry.timestamp).toLocaleDateString('pt-BR')}
                                    </span>
                                  </span>
                                  {ok ? (
                                    <CheckCircle2 className="h-4 w-4 text-green-700" aria-hidden="true" />
                                  ) : (
                                    <XCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                        {searchHistory.length > 3 && (
                          <a
                            href="#historico"
                            className="block text-center text-sm font-medium text-blue-700 underline-offset-2 hover:underline"
                          >
                            Ver histórico completo
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3" aria-hidden="true">
                          <Search className="h-5 w-5 text-gray-500" />
                        </div>
                        <p className="text-sm font-medium text-gray-900 mb-1">Nenhum histórico ainda</p>
                        <p className="text-xs text-gray-600">
                          Pesquise por perfis do Instagram para vê-los aqui
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Premium Features */}
                <Card className="bg-white/90 backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-lg">Recursos Premium</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <ul className="space-y-3">
                      {[
                        'Análise avançada de sentimentos',
                        'Comparação de concorrentes',
                        'Rastreamento de performance de posts',
                        'Insights de audiência',
                        'Efetividade de hashtags'
                      ].map((feature) => (
                        <li key={feature} className="flex items-start gap-2">
                          <Check className="mt-0.5 w-4 h-4 shrink-0 text-green-700" aria-hidden="true" />
                          <span className="text-sm text-gray-700">{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button asChild className="w-full">
                      <Link href={isGuest ? '/register' : '/upgrade'}>
                        {isGuest ? 'Criar conta gratuita' : 'Upgrade para Premium'}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              </aside>
            </div>

            {/* Full Search History Section */}
            {searchHistory.length > 0 && (
              <section id="historico" aria-labelledby="historico-title" className="mt-12 scroll-mt-6">
                <h2
                  id="historico-title"
                  className="mb-6 inline-block rounded-xl bg-white/90 px-4 py-2 text-2xl font-bold text-gray-900 backdrop-blur-sm"
                >
                  Histórico Completo de Pesquisas
                </h2>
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
        </div>
      </div>
    </AuthGuard>
  );
}
