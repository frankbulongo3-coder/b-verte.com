import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from '../lib/supabase';

interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  configured: boolean;
  isAdmin: boolean;
  adminReady: boolean;
  isBanned: boolean;
  bannedReason: string;
  signOut: () => Promise<void>;
}

const envAdmins = String(import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

const isEnvAdmin = (email?: string | null) => Boolean(email) && envAdmins.includes(String(email).toLowerCase());

const Ctx = createContext<AuthState>({
  user: null,
  session: null,
  loading: true,
  configured: supabaseConfigured,
  isAdmin: false,
  adminReady: false,
  isBanned: false,
  bannedReason: '',
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminReady, setAdminReady] = useState(false);
  const [isBanned, setIsBanned] = useState(false);
  const [bannedReason, setBannedReason] = useState('');

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    if (!supabase) {
      // No backend: the local demo lets you preview the admin screens.
      setIsAdmin(true);
      setAdminReady(true);
      setIsBanned(false);
      setBannedReason('');
      return;
    }
    if (!session?.user) {
      setIsAdmin(false);
      setIsBanned(false);
      setBannedReason('');
      setAdminReady(true);
      return;
    }
    const emailAdmin = isEnvAdmin(session.user.email);
    setAdminReady(false);
    supabase
      .from('profiles')
      .select('is_admin, banned, banned_reason')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(
        ({ data, error }) => {
          if (!alive) return;
          const row = data as { is_admin?: boolean; banned?: boolean; banned_reason?: string } | null;
          setIsAdmin((!error && Boolean(row?.is_admin)) || emailAdmin);
          setIsBanned(!error && Boolean(row?.banned));
          setBannedReason(!error ? row?.banned_reason || '' : '');
          setAdminReady(true);
        },
        () => {
          if (!alive) return;
          setIsAdmin(emailAdmin);
          setIsBanned(false);
          setBannedReason('');
          setAdminReady(true);
        },
      );
    return () => {
      alive = false;
    };
  }, [session?.user?.id]);

  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
  };

  return (
    <Ctx.Provider
      value={{
        user: session?.user ?? null,
        session,
        loading,
        configured: supabaseConfigured,
        isAdmin,
        adminReady,
        isBanned,
        bannedReason,
        signOut,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}
