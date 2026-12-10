"use client"

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import ResultsSkeleton from '@/components/ResultsSkeleton';

interface LoadingIndicatorProps {
  startTime: number;
  username?: string;
  /** Tempo típico de uma análise; a barra desacelera depois disso, sem nunca chegar a 100%. */
  expectedMs?: number;
}

const STEPS = [
  { at: 0, label: 'Conectando ao Instagram' },
  { at: 20, label: 'Coletando dados do perfil' },
  { at: 45, label: 'Lendo os posts mais recentes' },
  { at: 70, label: 'Calculando engajamento' },
  { at: 88, label: 'Montando o ranking' },
];

// Curva assintótica: anda rápido no começo e desacelera perto do fim,
// o que passa a sensação de progresso contínuo mesmo em análises longas.
const progressFor = (elapsed: number, expected: number) =>
  Math.min(97, Math.round(100 * (1 - Math.exp(-elapsed / (expected * 0.55)))));

export default function LoadingIndicator({ startTime, username, expectedMs = 35_000 }: LoadingIndicatorProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setElapsed(Date.now() - startTime), 250);
    return () => clearInterval(id);
  }, [startTime]);

  const progress = progressFor(elapsed, expectedMs);
  const current = STEPS.reduce((acc, step, i) => (progress >= step.at ? i : acc), 0);
  const seconds = Math.floor(elapsed / 1000);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
      role="status"
      aria-live="polite"
    >
      <div className="glass-card rounded-2xl border p-5 space-y-4">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span className="font-medium text-gray-900">
            Analisando {username ? <span className="text-gradient-brand">@{username}</span> : 'perfil'}…
          </span>
          <span className="tabular-nums text-muted-foreground">
            {progress}% · {seconds}s
          </span>
        </div>
        <Progress value={progress} className="h-2" aria-label="Progresso da análise" />
        <ol className="grid gap-2 sm:grid-cols-5">
          {STEPS.map((step, i) => (
            <li
              key={step.label}
              className={cn(
                'flex items-center gap-2 text-xs transition-colors',
                i < current ? 'text-emerald-600' : i === current ? 'text-gray-900 font-medium' : 'text-gray-400'
              )}
            >
              {i < current ? (
                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : i === current ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <span className="h-1.5 w-1.5 mx-1 shrink-0 rounded-full bg-gray-300" aria-hidden="true" />
              )}
              {step.label}
            </li>
          ))}
        </ol>
        {seconds > 50 && (
          <p className="text-xs text-muted-foreground">
            Perfis com muitos posts podem levar até um minuto e meio. Não feche a página.
          </p>
        )}
      </div>

      <ResultsSkeleton />
    </motion.div>
  );
}
