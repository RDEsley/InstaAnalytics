'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase, AuthUser } from '@/lib/auth';
import { Session } from '@supabase/supabase-js';
import { GUEST_CHANGE_EVENT, exitGuestMode, isGuestMode } from '@/lib/guest';

export const useAuth = () => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const syncGuest = () => setIsGuest(isGuestMode());

    // Get initial session
    const getInitialSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user as AuthUser || null);
      syncGuest();
      setLoading(false);
    };

    getInitialSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user as AuthUser || null);
        setLoading(false);

        if (event === 'SIGNED_IN') {
          // Uma conta real substitui o modo visitante.
          if (isGuestMode()) exitGuestMode();
          router.push('/');
        } else if (event === 'SIGNED_OUT') {
          router.push('/login');
        }
      }
    );

    window.addEventListener(GUEST_CHANGE_EVENT, syncGuest);
    window.addEventListener('storage', syncGuest);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener(GUEST_CHANGE_EVENT, syncGuest);
      window.removeEventListener('storage', syncGuest);
    };
  }, [router]);

  return {
    user,
    session,
    isGuest: !user && isGuest,
    loading,
  };
};
