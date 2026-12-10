'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import AppShellSkeleton from '@/components/AppShellSkeleton';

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
    return requireAuth ? <AppShellSkeleton /> : <div className="auth-background min-h-screen" aria-busy="true" />;
  }

  if (requireAuth && !hasAccess) {
    return null;
  }

  if (!requireAuth && user) {
    return null;
  }

  return <>{children}</>;
}
