import { Stack } from 'expo-router';

/**
 * Auth group layout — login, OAuth success, etc.
 * All screens in this group share the same Stack navigator.
 */
export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="login" />
      <Stack.Screen name="success" />
    </Stack>
  );
}
