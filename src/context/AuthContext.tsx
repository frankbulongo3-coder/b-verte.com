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
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(supabaseConfigured);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminReady, setAdminReady] = useState(false);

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
      return;
    }
    if (!session?.user) {
      setIsAdmin(false);
      setAdminReady(true);
      return;
    }
    const emailAdmin = isEnvAdmin(session.user.email);
    setAdminReady(false);
    supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(
        ({ data, error }) => {
          if (!alive) return;
          setIsAdmin((!error && Boolean((data as { is_admin?: boolean } | null)?.is_admin)) || emailAdmin);
          setAdminReady(true);
        },
        () => {
          if (!alive) return;
          setIsAdmin(emailAdmin);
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
    <Ctx.Provider value={{ user: session?.user ?? null, session, loading, configured: supabaseConfigured, isAdmin, adminReady, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}
