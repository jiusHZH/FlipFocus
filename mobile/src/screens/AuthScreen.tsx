import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PlantGlyph } from '../components/PlantGlyph';
import { Button, Card, ErrorBanner, FormInput } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors, radius, spacing } from '../theme';

export function AuthScreen() {
  const { signIn, register, actionLoading, bootstrapError } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState('');

  function switchMode(nextMode: 'login' | 'register') {
    setMode(nextMode);
    setErrors({});
    setRequestError('');
  }

  function fillDemoAccount() {
    setMode('login');
    setEmail('demo@flipfocus.app');
    setPassword('FlipFocus123!');
    setErrors({});
    setRequestError('');
  }

  async function submit() {
    const nextErrors: Record<string, string> = {};
    const cleanEmail = email.trim().toLowerCase();
    if (mode === 'register' && (!name.trim() || name.trim().length > 60)) nextErrors.name = 'Enter your name (1–60 characters).';
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) nextErrors.email = 'Enter a valid email address.';
    if (password.length < 6) nextErrors.password = 'Password must contain at least 6 characters.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setRequestError('');
    try {
      if (mode === 'login') await signIn(cleanEmail, password);
      else await register(name.trim(), cleanEmail, password);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to authenticate. Please try again.');
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <View style={styles.brandBlock}>
        <View style={styles.logoWrap}>
          <PlantGlyph species="sprout" size={76} />
        </View>
        <Text style={styles.brand}>FlipFocus</Text>
        <Text style={styles.tagline}>Grow your attention. One flip at a time.</Text>
      </View>

      <Card style={styles.authCard}>
        <View style={styles.segmentedControl}>
          {(['login', 'register'] as const).map((item) => (
            <Pressable key={item} onPress={() => switchMode(item)} style={[styles.segment, mode === item && styles.activeSegment]}>
              <Text style={[styles.segmentText, mode === item && styles.activeSegmentText]}>{item === 'login' ? 'Log in' : 'Register'}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.heading}>{mode === 'login' ? 'Welcome back' : 'Start your garden'}</Text>
        <Text style={styles.description}>{mode === 'login' ? 'Your plants have been waiting for you.' : 'Create an account and turn focused moments into a living planet.'}</Text>

        <ErrorBanner message={requestError || bootstrapError} />
        {mode === 'register' && (
          <FormInput label="Name" value={name} onChangeText={setName} placeholder="Alex Chen" autoCapitalize="words" error={errors.name} maxLength={60} />
        )}
        <FormInput label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={errors.email} />
        <FormInput label="Password" value={password} onChangeText={setPassword} placeholder="At least 6 characters" secureTextEntry autoCapitalize="none" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} error={errors.password} onSubmitEditing={() => void submit()} />
        <Button label={mode === 'login' ? 'Log in to FlipFocus' : 'Create my account'} onPress={() => void submit()} loading={actionLoading} style={styles.submitButton} />
        <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerText}>FOR A QUICK TOUR</Text><View style={styles.dividerLine} /></View>
        <Button label="Fill Demo Account" onPress={fillDemoAccount} variant="secondary" disabled={actionLoading} />
        <Text style={styles.demoHint}>Fills the seeded demo credentials. Tap Log in afterwards.</Text>
      </Card>
      <Text style={styles.footer}>A calmer way to focus, one small plant at a time.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bgCanvas },
  content: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 460, alignSelf: 'center', padding: spacing.lg, paddingVertical: 40 },
  brandBlock: { alignItems: 'center', marginBottom: spacing.lg },
  logoWrap: { width: 92, height: 92, borderRadius: 46, backgroundColor: colors.bgMintAccent, borderWidth: 1, borderColor: colors.borderSubtle, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  brand: { color: colors.textPrimary, fontSize: 36, lineHeight: 44, fontWeight: '800', letterSpacing: -1 },
  tagline: { color: colors.textSecondary, fontSize: 14, lineHeight: 21, textAlign: 'center' },
  authCard: { padding: spacing.lg, borderRadius: 28 },
  segmentedControl: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.bgSurfaceMuted, marginBottom: spacing.lg },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.pill },
  activeSegment: { backgroundColor: colors.bgSurface, borderWidth: 1, borderColor: colors.borderSubtle },
  segmentText: { color: colors.textSecondary, fontWeight: '600', fontSize: 14 },
  activeSegmentText: { color: colors.primaryDark, fontWeight: '700' },
  heading: { color: colors.textPrimary, fontSize: 24, fontWeight: '800', marginBottom: 5 },
  description: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, marginBottom: spacing.lg },
  submitButton: { marginTop: 2 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: spacing.lg },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.borderSubtle },
  dividerText: { color: colors.textMuted, fontSize: 9, letterSpacing: 1.1, fontWeight: '700' },
  demoHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 9 },
  footer: { color: colors.textMuted, fontSize: 12, textAlign: 'center', marginTop: spacing.lg },
});
