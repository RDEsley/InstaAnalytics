import { cn } from '@/lib/utils';

const Bone = ({ className, style }: { className?: string; style?: React.CSSProperties }) => (
  <div className={cn('shimmer rounded-md', className)} style={style} />
);

/** Esqueleto ("ghost") com o mesmo formato do painel de resultados. */
export default function ResultsSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      {/* Cabeçalho do perfil */}
      <div className="glass-card rounded-2xl border p-6">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <Bone className="h-24 w-24 rounded-full" />
          <div className="w-full flex-1 space-y-3">
            <Bone className="h-6 w-48" />
            <Bone className="h-4 w-32" />
            <Bone className="h-4 w-full max-w-md" />
          </div>
        </div>
      </div>

      {/* Cards de números */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-card space-y-3 rounded-2xl border p-4">
            <Bone className="h-3 w-20" />
            <Bone className="h-7 w-24" />
          </div>
        ))}
      </div>

      {/* Abas + gráfico */}
      <div className="flex gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Bone key={i} className="h-9 w-28 rounded-full" />
        ))}
      </div>
      <div className="glass-card space-y-4 rounded-2xl border p-6">
        <Bone className="h-5 w-40" />
        <div className="flex h-56 items-end gap-3">
          {[60, 85, 45, 95, 70, 55, 80, 40].map((h, i) => (
            <Bone key={i} className="flex-1 rounded-t-md rounded-b-none" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>

      {/* Lista de posts */}
      <div className="glass-card space-y-4 rounded-2xl border p-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-4">
            <Bone className="h-16 w-16 shrink-0 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Bone className="h-4 w-3/4" />
              <Bone className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
