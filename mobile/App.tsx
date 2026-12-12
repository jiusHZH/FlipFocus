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
import { colors, radius, shadows, type } from './src/theme';

const tabs = [
  { id: 'focus', label: 'Focus', icon: 'timer-outline', activeIcon: 'timer', Screen: FocusScreen },
  { id: 'planet', label: 'Planet', icon: 'planet-outline', activeIcon: 'planet', Screen: PlanetScreen },
  { id: 'subjects', label: 'Subjects', icon: 'leaf-outline', activeIcon: 'leaf', Screen: SubjectsScreen },
  { id: 'stats', label: 'Stats', icon: 'bar-chart-outline', activeIcon: 'bar-chart', Screen: StatsScreen },
] as const;

type TabId = (typeof tabs)[number]['id'];

function GardenTabs() {
  const [activeTab, setActiveTab] = useState<TabId>('focus');
  const insets = useSafeAreaInsets();
  const focus = activeTab === 'focus';

  return (
    <SafeAreaView edges={['left', 'right']} style={[styles.shell, focus && styles.focus]}>
      {tabs.map(({ id, Screen }) => (
        <View key={id} style={[styles.panel, id !== activeTab && styles.hidden, id !== 'focus' && { paddingTop: insets.top }]}>
          <Screen />
        </View>
      ))}
      <View style={[styles.dock, { paddingBottom: Math.max(14, insets.bottom) }]}>
        <View accessibilityRole="tablist" style={styles.nav}>
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={tab.label}
                onPress={() => setActiveTab(tab.id)}
                style={({ pressed }) => [styles.item, selected && styles.selected, pressed && styles.pressed]}
              >
                <Ionicons name={selected ? tab.activeIcon : tab.icon} size={22} color={selected ? colors.primaryDark : colors.bgMintAccent} />
                <Text maxFontSizeMultiplier={1.3} style={[styles.label, selected && styles.selectedText]}>{tab.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </SafeAreaView>
  );
}

function MainShell() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={styles.loading}>
        <Text style={type.title}>FlipFocus</Text>
        <LoadingView label="Opening your garden…" />
      </View>
    );
  }
  if (!user) return <AuthScreen />;
  return <DataProvider><GardenTabs /></DataProvider>;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider><MainShell /></AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgCanvas },
  shell: { flex: 1, backgroundColor: colors.bgCanvas },
  focus: { backgroundColor: colors.bgSurface },
  panel: { flex: 1, minHeight: 0 },
  hidden: { display: 'none' },
  dock: { alignItems: 'center', paddingHorizontal: 18, paddingTop: 10 },
  nav: {
    ...shadows.floating, flexDirection: 'row', width: '100%', maxWidth: 480, padding: 6,
    backgroundColor: colors.primaryDark, borderRadius: radius.pill,
  },
  item: { flex: 1, minHeight: 54, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', gap: 3 },
  selected: { backgroundColor: colors.bgSurfaceMuted },
  pressed: { opacity: 0.75 },
  label: { color: colors.bgMintAccent, fontSize: 11, fontWeight: '500' },
  selectedText: { color: colors.primaryDark, fontWeight: '700' },
});
