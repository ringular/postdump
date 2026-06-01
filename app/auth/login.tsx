// Login / Sign-up screen
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme, spacing, borderRadius, textStyles } from '@/theme';

export default function LoginScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { signIn, signUp, isLoading, isAuthenticated } = useAuth();

  // Redirect to root — the root handler decides: onboarding or drafts
  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/');
    }
  }, [isAuthenticated, router]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAuth = async (mode: 'signin' | 'signup') => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Please fill in both fields');
      return;
    }
    setIsSubmitting(true);
    const fn = mode === 'signin' ? signIn : signUp;
    const { error } = await fn(email.trim(), password);
    setIsSubmitting(false);

    if (error) {
      Alert.alert('Error', error.message);
    } else if (mode === 'signup') {
      Alert.alert('Check your email', 'We sent you a confirmation link. Once confirmed, sign in.');
    }
    // On successful signIn, the auth listener will update and the app redirects automatically
  };

  const colors = theme.colours;

  return (
    <SafeAreaView style={[s.root, { backgroundColor: colors.background.primary }]}>
      <KeyboardAvoidingView
        style={s.inner}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.header}>
          <Text style={[s.title, { color: colors.text.primary }]}>PostDump</Text>
          <Text style={[s.subtitle, { color: colors.text.secondary }]}>
            Sign in to your account
          </Text>
        </View>

        <View style={s.form}>
          <TextInput
            style={[s.input, { backgroundColor: colors.background.secondary, color: colors.text.primary, borderColor: colors.border.default }]}
            placeholder="Email"
            placeholderTextColor={colors.text.tertiary}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={[s.input, { backgroundColor: colors.background.secondary, color: colors.text.primary, borderColor: colors.border.default }]}
            placeholder="Password"
            placeholderTextColor={colors.text.tertiary}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <Pressable
            style={[s.button, { backgroundColor: theme.brand.coral }, isSubmitting && s.buttonDisabled]}
            onPress={() => handleAuth('signin')}
            disabled={isSubmitting}>
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={[s.buttonText, { color: '#fff' }]}>Sign In</Text>
            )}
          </Pressable>

          <Pressable
            style={[s.buttonOutline, { borderColor: colors.border.default }]}
            onPress={() => handleAuth('signup')}
            disabled={isSubmitting}>
            <Text style={[s.buttonOutlineText, { color: colors.text.primary }]}>Create Account</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: spacing.xl },
  header: { marginBottom: spacing.xl * 2 },
  title: { ...textStyles.h1, marginBottom: spacing.xs },
  subtitle: { ...textStyles.body, fontSize: 16 },
  form: { gap: spacing.md },
  input: {
    height: 52,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  button: {
    height: 52,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { fontSize: 17, fontWeight: '600' },
  buttonOutline: {
    height: 52,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOutlineText: { fontSize: 17, fontWeight: '600' },
});
