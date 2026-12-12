import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Circle, Path, Svg } from 'react-native-svg';

import { apiRequest } from '../api/client';
import { Blossom, PlantArt, PlantGlyph } from '../components/PlantGlyph';
import { SubjectSheet } from '../components/SubjectSheet';
import { Button, Card, confirmAction, EmptyState, ErrorBanner, IconButton, LoadingView, ProgressBar, Screen } from '../components/ui';
import { useFocusData } from '../context/DataContext';
import { colors, plantColor, radius, type } from '../theme';
import { Subject } from '../types';
import { displaySpecies } from '../utils/format';

function Portrait({ subject }: { subject: Subject }) {
  return (
    <View style={styles.portrait}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Circle cx="77" cy="22" r="13" fill="#FFFDD7" />
        <Path d="M0 60Q18 40 48 62Q74 74 100 47V100H0Z" fill={colors.sage} />
        <Path d="M0 76Q30 81 61 68Q86 57 100 64V100H0Z" fill="#C5E397" />
        <Path d="M0 69Q33 78 48 86T100 81V100H0Z" fill={colors.grass} />
        <PlantArt color={plantColor(subject.color)} species={subject.plantSpecies} />
        <Blossom x={20} y={78} size={.68} />
        <Blossom x={78} y={88} size={.85} />
      </Svg>
    </View>
  );
}

export function SubjectsScreen() {
  const { subjects, loading, refreshing, error, refreshData } = useFocusData();
  const [editor, setEditor] = useState<Subject | null | undefined>();
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState('');

  async function remove(subject: Subject) {
    if (!await confirmAction('Delete this subject?', `This will permanently delete ${subject.name} and all its focus sessions.`)) return;
    setDeleting(true);
    setFailure('');
    try {
      await apiRequest(`/subjects/${subject.id}`, { method: 'DELETE' });
      await refreshData();
    } catch (reason) {
      setFailure(reason instanceof Error ? reason.message : 'Unable to delete this subject.');
    } finally {
      setDeleting(false);
    }
  }

  const add = (
    <Button label="New Subject" onPress={() => setEditor(null)} disabled={deleting} style={styles.newButton}
      textStyle={styles.newLabel} icon={<Ionicons name="add" size={18} color={colors.bgSurface} />} />
  );

  return (
    <Screen title="Subjects" headerRight={add} refreshing={refreshing} onRefresh={refreshData}>
      <ErrorBanner message={failure || error} />
      {loading && !subjects.length && <LoadingView label="Loading your subjects…" />}
      {!loading && !subjects.length && !error && (
        <Card style={styles.empty}>
          <PlantGlyph species="sprout" size={90} />
          <EmptyState title="Plant your first subject" message="Choose a plant and set a weekly focus goal." />
          {add}
        </Card>
      )}
      {subjects.map(subject => (
        <Card key={subject.id}>
          <View style={styles.row}>
            <Portrait subject={subject} />
            <View style={styles.copy}>
              <Text style={styles.name}>{subject.name}</Text>
              <Text style={styles.secondary}>{displaySpecies(subject.plantSpecies)}</Text>
              <Text style={styles.secondary}>{subject.totalSessions} {subject.totalSessions === 1 ? 'session' : 'sessions'}</Text>
            </View>
            <View style={styles.actions}>
              <IconButton label={`Edit ${subject.name}`} icon="pencil-outline" disabled={deleting} onPress={() => setEditor(subject)} />
              <IconButton label={`Delete ${subject.name}`} icon="trash-outline" destructive disabled={deleting} onPress={() => remove(subject)} />
            </View>
          </View>
          <View style={styles.progress}>
            <Text style={styles.secondary}>Weekly goal</Text>
            <Text style={styles.minutes}>{subject.weeklyCompletedMinutes} / {subject.weeklyGoalMinutes} min</Text>
          </View>
          <ProgressBar progress={subject.weeklyCompletedMinutes / subject.weeklyGoalMinutes} color={plantColor(subject.color)} />
        </Card>
      ))}
      {editor !== undefined && <SubjectSheet subject={editor} close={() => setEditor(undefined)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  newButton: { paddingHorizontal: 12, minHeight: 42, paddingVertical: 9, gap: 4 },
  newLabel: { fontSize: 13 },
  empty: { alignItems: 'center', paddingVertical: 32 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  portrait: { width: '25%', maxWidth: 86, aspectRatio: 1, overflow: 'hidden', borderRadius: radius.md, backgroundColor: colors.bgMintAccent },
  copy: { flex: 1, gap: 3 },
  name: { ...type.heading, fontSize: 17, fontWeight: '700' },
  secondary: { color: colors.textSecondary, fontSize: 13, lineHeight: 18 },
  actions: { gap: 5 },
  progress: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', marginTop: 14, marginBottom: 8 },
  minutes: { ...type.label, fontSize: 13, color: colors.primaryDark },
});
