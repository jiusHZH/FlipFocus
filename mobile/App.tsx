import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadingView } from './src/components/ui';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { DataProvider } from './src/context/DataContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { FocusScreen } from './src/screens/FocusScreen';
import { PlanetScreen } from './src/screens/PlanetScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { SubjectsScreen } from './src/screens/SubjectsScreen';
import { colors, radius } from './src/theme';

const tabs = [
  { id: 'focus', label: 'Focus', icon: 'timer-outline', activeIcon: 'timer' },
  { id: 'planet', label: 'Planet', icon: 'planet-outline', activeIcon: 'planet' },
  { id: 'subjects', label: 'Subjects', icon: 'leaf-outline', activeIcon: 'leaf' },
  { id: 'stats', label: 'Stats', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
] as const;

type TabId = (typeof tabs)[number]['id'];

function MainShell() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('focus');
  const insets = useSafeAreaInsets();

  if (loading) {
    return <View style={styles.loadingScreen}><Text style={styles.loadingBrand}>FlipFocus</Text><LoadingView label="Opening your garden…" /></View>;
  }
  if (!user) return <AuthScreen />;

  return (
    <DataProvider>
      <View style={styles.appBody}>
        <View style={[styles.tabPanel, activeTab !== 'focus' && styles.hiddenPanel]}><FocusScreen /></View>
        <View style={[styles.tabPanel, activeTab !== 'planet' && styles.hiddenPanel]}><PlanetScreen /></View>
        <View style={[styles.tabPanel, activeTab !== 'subjects' && styles.hiddenPanel]}><SubjectsScreen /></View>
        <View style={[styles.tabPanel, activeTab !== 'stats' && styles.hiddenPanel]}><StatsScreen /></View>
      </View>
      <View pointerEvents="box-none" style={[styles.navPosition, { bottom: Math.max(12, insets.bottom + 4) }]}>
        <View style={styles.navBar}>
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={tab.label} onPress={() => setActiveTab(tab.id)} style={[styles.navItem, active && styles.navItemActive]}>
                <Ionicons name={active ? tab.activeIcon : tab.icon} size={20} color={active ? '#FFFFFF' : colors.textSecondary} />
                <Text style={[styles.navText, active && styles.navTextActive]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </DataProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <AuthProvider>
          <MainShell />
        </AuthProvider>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.bgCanvas },
  loadingScreen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgCanvas },
  loadingBrand: { color: colors.textPrimary, fontSize: 32, fontWeight: '800', marginBottom: -30 },
  appBody: { flex: 1 },
  tabPanel: { flex: 1 },
  hiddenPanel: { display: 'none' },
  navPosition: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  navBar: { width: '100%', maxWidth: 520, height: 72, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: 28, padding: 7, shadowColor: colors.primaryDark, shadowOpacity: 0.13, shadowRadius: 18, shadowOffset: { width: 0, height: 7 }, elevation: 8 },
  navItem: { flex: 1, height: 56, borderRadius: 21, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navItemActive: { backgroundColor: colors.primary },
  navText: { color: colors.textSecondary, fontSize: 10, fontWeight: '600' },
  navTextActive: { color: '#FFFFFF', fontWeight: '700' },
});
