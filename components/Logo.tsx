import { cn } from '@/lib/utils';

export default function Logo({ variant = 'dark', className }: { variant?: 'dark' | 'light'; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand shadow-lg shadow-pink-500/25">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden="true">
          <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" strokeLinecap="round" />
        </svg>
      </div>
      <span className={cn('text-xl font-bold tracking-tight', variant === 'light' ? 'text-white' : 'text-gray-900')}>
        Insta<span className="text-gradient-brand">Analytics</span>
      </span>
    </div>
  );
}
