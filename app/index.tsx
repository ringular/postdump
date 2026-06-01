import { Redirect } from 'expo-router';
import { useAppStore } from '@/store';
import { useAuth } from '@/contexts/AuthContext';
import { isSupabaseAvailable } from '@/lib/supabase';

/**
 * Default route — redirects based on auth + onboarding state.
 * When Supabase is not configured, skips auth and goes straight to the app.
 */
export default function Index() {
  const isOnboardingComplete = useAppStore((s) => s.isOnboardingComplete);
  const { isAuthenticated, isLoading } = useAuth();
  const hasSupabase = isSupabaseAvailable();

  if (isLoading && hasSupabase) {
    // Auth initializing — hold at root so onboarding isn't skipped
    // The login screen / root handler will route correctly once loaded
    return null;
  }

  // If Supabase is configured and user is not authenticated, show login
  if (hasSupabase && !isAuthenticated) {
    return <Redirect href="/auth/login" />;
  }

  if (isOnboardingComplete) {
    return <Redirect href="/(tabs)/drafts" />;
  }

  return <Redirect href="/(onboarding)/welcome" />;
}
