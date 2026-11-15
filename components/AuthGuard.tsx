'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Loader2 } from 'lucide-react';

interface AuthGuardProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  /** Permite o modo visitante em páginas protegidas. */
  allowGuest?: boolean;
}

export default function AuthGuard({ children, requireAuth = true, allowGuest = false }: AuthGuardProps) {
  const { user, isGuest, loading } = useAuth();
  const router = useRouter();
  const hasAccess = Boolean(user) || (allowGuest && isGuest);

  useEffect(() => {
    if (!loading) {
      if (requireAuth && !hasAccess) {
        router.push(isGuest ? '/register' : '/login');
      } else if (!requireAuth && user) {
        router.push('/');
      }
    }
  }, [user, isGuest, hasAccess, loading, requireAuth, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Carregando...</span>
        </div>
      </div>
    );
  }

  if (requireAuth && !hasAccess) {
    return null;
  }

  if (!requireAuth && user) {
    return null;
  }

  return <>{children}</>;
}
