// Auth context — provides session, user, signIn, signUp, signOut across the app
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getSupabase, isSupabaseAvailable } from '@/lib/supabase';
import { useAppStore } from '@/store';
import type { Session, User, AuthError } from '@supabase/supabase-js';

interface AuthState {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signUp: (email: string, password: string) => Promise<{ error: AuthError | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  session: null,
  user: null,
  isLoading: true,
  isAuthenticated: false,
  signIn: async () => ({ error: null }),
  signUp: async () => ({ error: null }),
  signOut: async () => {},
});

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const supabaseAvailable = isSupabaseAvailable();

  useEffect(() => {
    if (!supabaseAvailable) {
      // No Supabase configured — skip auth, app works in dev mode
      setIsLoading(false);
      return;
    }

    const supabase = getSupabase()!;

    // Get initial session
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setIsLoading(false);
    });

    // Listen for auth state changes + sync user to Zustand store
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      // Bridge Supabase user into the Zustand store (uses getState to avoid rerenders)
      if (newSession?.user) {
        useAppStore.getState().setSupabaseUser(newSession.user.id);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabaseAvailable]);

  // Sync any pending local ideas to backend once authenticated
  useEffect(() => {
    if (!isLoading && supabaseAvailable) {
      const userId = useAppStore.getState().userId;
      if (userId) {
        useAppStore.getState().syncPendingIdeas(userId).then((synced) => {
          if (synced > 0) console.log(`[AuthContext] synced ${synced} pending local ideas`);
        });
      }
    }
  }, [isLoading, session?.user?.id, supabaseAvailable]); // eslint-disable-line react-hooks/exhaustive-deps

  const signIn = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase();
    if (!supabase) return { error: { message: 'Supabase not configured', status: 500 } as AuthError };
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const supabase = getSupabase();
    if (!supabase) return { error: { message: 'Supabase not configured', status: 500 } as AuthError };
    const { error } = await supabase.auth.signUp({ email, password });
    return { error };
  }, []);

  const signOut = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const value: AuthState = {
    session,
    user: session?.user ?? null,
    isLoading,
    isAuthenticated: !!session?.user,
    signIn,
    signUp,
    signOut,
  };

  return React.createElement(AuthContext.Provider, { value }, children);
}
