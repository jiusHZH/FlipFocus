import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FocusCharts } from '../components/FocusCharts';
import { Overview } from '../components/Overview';
import { Passport } from '../components/Passport';
import { Records } from '../components/Records';
import { ErrorBanner, LoadingView, Screen } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useFocusData } from '../context/DataContext';
import { colors, radius, type } from '../theme';

const sections = [
  { title: 'Overview', icon: 'grid-outline' },
  { title: 'Stats', icon: 'stats-chart-outline' },
  { title: 'Records', icon: 'book-outline' },
] as const;

export function StatsScreen() {
  const { signOut } = useAuth();
  const { summary, sessions, loading, refreshing, error, refreshData } = useFocusData();
  const [section, setSection] = useState<(typeof sections)[number]['title']>('Overview');
  return (
    <Screen title="Focus Passport" refreshing={refreshing} onRefresh={refreshData}
      headerRight={
        <Pressable accessibilityLabel="Log out" accessibilityRole="button" style={styles.logout} onPress={signOut}>
          <Ionicons name="log-out-outline" color={colors.primaryDark} size={18} />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      }>
      <Passport />
      <ErrorBanner message={error} />
      <View style={styles.segments} accessibilityRole="tablist" accessibilityLabel="Passport sections">
        {sections.map(({ title, icon }) => {
          const selected = title === section;
          return (
            <Pressable
              key={title}
              accessibilityRole="tab"
              accessibilityLabel={title}
              accessibilityState={{ selected }}
              style={[styles.tab, selected && styles.active]}
              onPress={() => setSection(title)}
            >
              <Ionicons name={icon} size={19} color={selected ? colors.primaryDark : colors.bgSurface} />
              <Text style={[styles.label, selected && styles.activeText]}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
      {loading && !summary && <LoadingView label="Loading your passport…" />}
      {summary && section === 'Overview' && <Overview summary={summary} />}
      {summary && section === 'Stats' && <FocusCharts summary={summary} sessions={sessions} />}
      {!loading && section === 'Records' && <Records sessions={sessions} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logout: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40 },
  logoutText: { ...type.label, fontSize: 13, color: colors.primaryDark },
  segments: { backgroundColor: colors.primary, padding: 5, borderRadius: 27, flexDirection: 'row', marginBottom: 16 },
  tab: { alignItems: 'center', justifyContent: 'center', gap: 3, minHeight: 51, flex: 1, borderRadius: 23 },
  active: { backgroundColor: colors.bgSurfaceMuted },
  label: { color: colors.bgSurface, fontWeight: '600', fontSize: 12 },
  activeText: { color: colors.primaryDark },
});
