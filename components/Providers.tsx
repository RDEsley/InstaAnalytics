'use client';

import { MotionConfig } from 'framer-motion';
import { Toaster } from '@/components/ui/sonner';

// Animações seguem a preferência "reduzir movimento" do sistema, e os avisos
// (toasts) ficam disponíveis em todas as páginas.
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster theme="light" position="top-center" richColors closeButton />
    </MotionConfig>
  );
}
