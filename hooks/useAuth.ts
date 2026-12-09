'use client';

import { useEffect, useState } from 'react';
import { authClient, AuthUser } from '@/lib/auth-client';
import { GUEST_CHANGE_EVENT, exitGuestMode, isGuestMode } from '@/lib/guest';

export const useAuth = () => {
  const { data, isPending } = authClient.useSession();
  // null = o localStorage ainda não foi lido. Sem isso, o AuthGuard decide antes
  // de saber que é visitante e manda de volta para o /login.
  const [isGuest, setIsGuest] = useState<boolean | null>(null);
  const user = (data?.user as AuthUser | undefined) ?? null;

  useEffect(() => {
    const syncGuest = () => setIsGuest(isGuestMode());
    syncGuest();

    window.addEventListener(GUEST_CHANGE_EVENT, syncGuest);
    window.addEventListener('storage', syncGuest);
    return () => {
      window.removeEventListener(GUEST_CHANGE_EVENT, syncGuest);
      window.removeEventListener('storage', syncGuest);
    };
  }, []);

  // Uma conta real substitui o modo visitante.
  useEffect(() => {
    if (user && isGuestMode()) exitGuestMode();
  }, [user]);

  return {
    user,
    session: data?.session ?? null,
    isGuest: !user && isGuest === true,
    loading: isPending || isGuest === null,
  };
};
