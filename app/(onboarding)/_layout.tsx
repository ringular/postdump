import { Stack, Redirect } from 'expo-router';
import { useAppStore } from '@/store';

/**
 * Onboarding group layout — redirects to the main app
 * once onboarding is complete.
 */
export default function OnboardingLayout() {
  const isOnboardingComplete = useAppStore((s) => s.isOnboardingComplete);

  if (isOnboardingComplete) {
    return <Redirect href="/(tabs)/drafts" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}>
      <Stack.Screen name="welcome" />
      <Stack.Screen name="questionnaire" />
      <Stack.Screen name="connect" />
      <Stack.Screen name="analysis" />
    </Stack>
  );
}
