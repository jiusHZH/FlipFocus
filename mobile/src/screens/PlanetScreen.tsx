import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { MemoryCard } from '../components/MemoryCard';
import { PlanetGlobe, plantsPerPage } from '../components/PlanetGlobe';
import { Card, EmptyState, ErrorBanner, IconButton, LoadingView, ProgressBar, Screen } from '../components/ui';
import { useFocusData } from '../context/DataContext';
import { colors, radius, type } from '../theme';

export function PlanetScreen() {
  const { sessions, summary, loading, refreshing, refreshData, error } = useFocusData();
  const [selectedId, setSelectedId] = useState<number>();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { width, height } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const pages = Math.ceil(sessions.length / plantsPerPage);
  const current = Math.min(page, Math.max(0, pages - 1));
  const visible = sessions.slice(current * plantsPerPage, (current + 1) * plantsPerPage);
  const selected = visible.find(session => session.id === selectedId);
  const stage = summary?.planetStage;
  const minutes = summary?.totalFocusedMinutes ?? 0;

  function turnPage(offset: number) {
    setPage(current + offset);
    setSelectedId(undefined);
  }

  return (
    <Screen title="My Planet" refreshing={refreshing} onRefresh={refreshData} scrollRef={scroll}
      headerRight={summary && (
        <View style={styles.count}>
          <Ionicons name="leaf" color={colors.primary} size={17} />
          <Text style={styles.countText}>{summary.plantsGrown} grown</Text>
        </View>
      )}>
      <ErrorBanner message={error} />
      {loading && !summary && <LoadingView />}
      {stage && (
        <>
          <Card style={styles.stage}>
            <View style={styles.row}>
              <Text style={styles.level}>Lv.{stage.level}</Text>
              <Text style={[styles.name, width < 365 && { fontSize: 16 }]}>{stage.name}</Text>
            </View>
            <ProgressBar progress={minutes / stage.nextLevelMinutes} />
            <View style={styles.row}>
              <Text style={styles.caption}>{minutes} min</Text>
              <Text style={styles.caption}>{minutes >= stage.nextLevelMinutes ? 'Highest level' : `${stage.nextLevelMinutes - minutes} min to next level`}</Text>
            </View>
          </Card>
          <PlanetGlobe sessions={visible} selectedId={selected?.id} onSelect={id => setSelectedId(id === selectedId ? undefined : id)} />
          {pages > 1 && (
            <View style={styles.pages}>
              <IconButton label="Newer sessions" icon="chevron-back" disabled={!current} onPress={() => turnPage(-1)} />
              <Text style={styles.caption}>{current + 1} / {pages}</Text>
              <IconButton label="Older sessions" icon="chevron-forward" disabled={current === pages - 1} onPress={() => turnPage(1)} />
            </View>
          )}
          {selected ? (
            <View onLayout={({ nativeEvent: { layout } }) => {
              if (height < 740) scroll.current?.scrollTo({ y: Math.max(0, layout.y - height * .4) });
            }}>
              <MemoryCard session={selected} close={<IconButton icon="close" label="Close memory" onPress={() => setSelectedId(undefined)} />} />
            </View>
          ) : sessions.length ? (
            <View style={styles.guide}>
              <View style={styles.legend}>
                <Ionicons name="leaf" size={16} color={colors.primary} />
                <Text style={styles.caption}>Completed</Text>
                <Ionicons name="git-branch-outline" size={16} color={colors.warning} />
                <Text style={styles.caption}>Interrupted</Text>
              </View>
              <Text style={styles.hint}>Tap a plant to revisit a session.</Text>
            </View>
          ) : <EmptyState title="Your first seed awaits" message="Complete a focus session to grow a plant here." />}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  count: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, paddingVertical: 8, paddingHorizontal: 13, backgroundColor: colors.bgMintAccent },
  countText: { ...type.label, color: colors.primaryDark },
  stage: { gap: 12, backgroundColor: '#FBFFF9', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  level: { ...type.label, backgroundColor: colors.primary, color: colors.bgSurface, borderRadius: radius.pill, overflow: 'hidden', paddingHorizontal: 11, paddingVertical: 5 },
  name: { ...type.heading, flex: 1, fontWeight: '700' },
  caption: { color: colors.textSecondary, fontSize: 13 },
  pages: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 18, marginBottom: 12 },
  guide: { alignItems: 'center', paddingVertical: 18, gap: 10 },
  legend: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  hint: { ...type.journal, fontStyle: 'italic', fontSize: 17 },
});
