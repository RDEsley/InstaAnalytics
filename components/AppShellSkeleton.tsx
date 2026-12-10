/** Esqueleto do painel exibido enquanto a sessão é verificada (evita tela em branco). */
export default function AppShellSkeleton() {
  return (
    <div className="dashboard-background min-h-screen" role="status" aria-label="Carregando">
      <div className="h-16 border-b border-white/60 bg-white/70 backdrop-blur-lg">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-gradient-brand opacity-80" />
            <div className="shimmer h-5 w-36 rounded-md" />
          </div>
          <div className="shimmer h-8 w-8 rounded-full" />
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-6 lg:col-span-3">
          <div className="space-y-3">
            <div className="shimmer h-4 w-28 rounded-md" />
            <div className="shimmer h-9 w-full max-w-lg rounded-md" />
            <div className="shimmer h-4 w-full max-w-xl rounded-md" />
          </div>
          <div className="shimmer h-14 w-full rounded-2xl" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="shimmer h-20 rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="shimmer hidden h-64 rounded-2xl lg:block" />
      </div>
      <span className="sr-only">Carregando…</span>
    </div>
  );
}
