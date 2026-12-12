import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Forest } from '../components/Forest';
import { ScenicDrawer } from '../components/ScenicDrawer';
import { PlantGlyph } from '../components/PlantGlyph';
import { Button, ErrorBanner, FormInput } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { colors, radius, shadows, type } from '../theme';

export function AuthScreen() {
  const { signIn, register, actionLoading, bootstrapError } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState('');

  const login = mode === 'login';
  const transition = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    transition.setValue(0);
    const fade = Animated.timing(transition, { toValue: 1, duration: 210, useNativeDriver: Platform.OS !== 'web' });
    fade.start();
    return () => fade.stop();
  }, [mode, transition]);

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
    if (actionLoading) return;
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
    <ScenicDrawer
      auth
      landscape={<Forest scene="welcome" />}
      overlay={
        <View style={styles.brandBlock}>
          <View style={styles.badge}><PlantGlyph species="sprout" size={46} /></View>
          <Text style={styles.brand}>FlipFocus</Text>
        </View>
      }
    >
      <View style={styles.switcher}>
        {(['login', 'register'] as const).map(item => (
          <Pressable
            key={item}
            accessibilityRole="tab"
            accessibilityState={{ selected: item === mode }}
            disabled={actionLoading}
            onPress={() => switchMode(item)}
            style={[styles.tab, item === mode && styles.selected]}
          >
            <Text style={[styles.tabLabel, item === mode && styles.selectedLabel]}>{item === 'login' ? 'Log in' : 'Register'}</Text>
          </Pressable>
        ))}
      </View>
      <Animated.View style={{ opacity: transition }}>
        <ErrorBanner message={requestError || bootstrapError} />
        {!login && (
          <FormInput label="Name" value={name} onChangeText={setName} placeholder="Your name"
            autoCapitalize="words" autoComplete="name" error={errors.name} maxLength={60} />
        )}
        <FormInput label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com"
          keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" error={errors.email} />
        <FormInput label="Password" value={password} onChangeText={setPassword} placeholder="At least 6 characters"
          secureTextEntry autoCapitalize="none" autoComplete={login ? 'current-password' : 'new-password'}
          error={errors.password} onSubmitEditing={submit} />
        <Button label={login ? 'Log in' : 'Create account'} onPress={submit} loading={actionLoading} style={styles.submit} />
      </Animated.View>
      <Pressable accessibilityRole="button" onPress={fillDemoAccount} disabled={actionLoading} style={styles.demo}>
        <Text style={styles.demoLabel}>Try Demo Account</Text>
      </Pressable>
    </ScenicDrawer>
  );
}

const styles = StyleSheet.create({
  brandBlock: { alignItems: 'center', paddingTop: 18, gap: 8, zIndex: 1 },
  badge: {
    ...shadows.paper, backgroundColor: colors.bgSurface, width: 66, height: 66, borderRadius: radius.pill,
    alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.bgSurfaceMuted,
  },
  brand: { ...type.title, fontSize: 38, lineHeight: 46, color: colors.primaryDark, letterSpacing: -1.5 },
  switcher: { flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.bgSurfaceMuted, marginVertical: 24 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: radius.pill },
  selected: { ...shadows.paper, backgroundColor: colors.bgSurface },
  tabLabel: { ...type.body, fontWeight: '500' },
  selectedLabel: { color: colors.primaryDark, fontWeight: '700' },
  submit: { ...shadows.floating, minHeight: 52, marginTop: 6 },
  demo: { alignSelf: 'center', padding: 14, marginTop: 6 },
  demoLabel: { ...type.label, color: colors.primary },
});
