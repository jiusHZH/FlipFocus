import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../api/client';
import { PlantGlyph } from '../components/PlantGlyph';
import { Button, Card, EmptyState, ErrorBanner, FormInput, LoadingView, ProgressBar, Screen, SectionHeader, confirmAction } from '../components/ui';
import { useFocusData } from '../context/DataContext';
import { colors, radius, spacing, subjectColors } from '../theme';
import { PlantSpecies, Subject } from '../types';
import { displaySpecies, formatMinutes } from '../utils/format';

const speciesOptions: PlantSpecies[] = ['monstera', 'fern', 'sprout', 'cactus', 'bonsai', 'bamboo'];

export function SubjectsScreen() {
  const { subjects, loading, refreshing, error: dataError, refreshData } = useFocusData();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('120');
  const [color, setColor] = useState(subjectColors[0]);
  const [species, setSpecies] = useState<PlantSpecies>('monstera');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [requestError, setRequestError] = useState('');

  function resetForm() {
    setEditingId(null);
    setName('');
    setGoal('120');
    setColor(subjectColors[0]);
    setSpecies('monstera');
    setErrors({});
    setRequestError('');
  }

  function editSubject(subject: Subject) {
    setEditingId(subject.id);
    setName(subject.name);
    setGoal(String(subject.weeklyGoalMinutes));
    setColor(subjectColors.includes(subject.color) ? subject.color : subjectColors[0]);
    setSpecies(subject.plantSpecies);
    setErrors({});
    setRequestError('');
  }

  async function saveSubject() {
    const nextErrors: Record<string, string> = {};
    const weeklyGoalMinutes = Number(goal);
    if (!name.trim() || name.trim().length > 50) nextErrors.name = 'Enter a subject name (1–50 characters).';
    if (!Number.isInteger(weeklyGoalMinutes) || weeklyGoalMinutes < 10 || weeklyGoalMinutes > 2400) nextErrors.goal = 'Enter a whole number from 10 to 2400 minutes.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    setRequestError('');
    const body = { name: name.trim(), weeklyGoalMinutes, color, plantSpecies: species };
    try {
      if (editingId) await apiRequest<{ subject: Subject }>(`/subjects/${editingId}`, { method: 'PUT', body });
      else await apiRequest<{ subject: Subject }>('/subjects', { method: 'POST', body });
      resetForm();
      await refreshData();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to save this subject.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubject(subject: Subject) {
    const confirmed = await confirmAction('Delete this subject?', `${subject.name} and its related sessions may be removed. This cannot be undone.`);
    if (!confirmed) return;
    setDeletingId(subject.id);
    setRequestError('');
    try {
      await apiRequest(`/subjects/${subject.id}`, { method: 'DELETE' });
      if (editingId === subject.id) resetForm();
      await refreshData();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to delete this subject.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Screen title="Subjects" eyebrow="PLANT WITH PURPOSE" subtitle="Choose what to learn and set a gentle weekly intention." refreshing={refreshing} onRefresh={() => void refreshData()}>
      <ErrorBanner message={requestError || dataError} />
      <Card style={styles.formCard}>
        <View style={styles.formHeadingRow}>
          <View style={styles.formIcon}><Ionicons name={editingId ? 'pencil' : 'add'} size={23} color={colors.primary} /></View>
          <View style={styles.formHeadingCopy}>
            <Text style={styles.formTitle}>{editingId ? 'Edit Subject' : 'Add a Subject'}</Text>
            <Text style={styles.formSubtitle}>{editingId ? 'Refine its goal or plant identity.' : 'Give each focus session a clear purpose.'}</Text>
          </View>
        </View>
        <FormInput label="Subject name" value={name} onChangeText={setName} placeholder="e.g. Mobile Development" maxLength={50} error={errors.name} />
        <FormInput label="Weekly goal (minutes)" value={goal} onChangeText={setGoal} placeholder="120" keyboardType="number-pad" error={errors.goal} />

        <Text style={styles.inputLabel}>Theme color</Text>
        <View style={styles.colorRow}>
          {subjectColors.map((item) => (
            <Pressable key={item} accessibilityLabel={`Select color ${item}`} onPress={() => setColor(item)} style={[styles.colorSwatch, { backgroundColor: item }, color === item && styles.colorSwatchSelected]}>
              {color === item && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
            </Pressable>
          ))}
        </View>

        <Text style={styles.inputLabel}>Plant species</Text>
        <View style={styles.speciesGrid}>
          {speciesOptions.map((item) => (
            <Pressable key={item} onPress={() => setSpecies(item)} style={[styles.speciesOption, species === item && styles.speciesOptionSelected]}>
              <PlantGlyph species={item} color={color} size={42} />
              <Text style={[styles.speciesText, species === item && styles.speciesTextSelected]}>{displaySpecies(item)}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.formActions}>
          {editingId ? <Button label="Cancel" onPress={resetForm} variant="ghost" style={styles.formAction} /> : null}
          <Button label={editingId ? 'Save Changes' : 'Create Subject'} onPress={() => void saveSubject()} loading={saving} style={styles.formAction} />
        </View>
      </Card>

      <SectionHeader title="Your Subjects" caption={`${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'} growing this week`} />
      {loading && !subjects.length ? <LoadingView label="Loading your subjects…" /> : null}
      {!loading && !subjects.length ? <Card><EmptyState title="Your garden needs a subject" message="Use the form above to create a subject, weekly goal, and matching plant." /></Card> : null}
      {subjects.map((subject) => {
        const progress = subject.weeklyGoalMinutes ? subject.weeklyCompletedMinutes / subject.weeklyGoalMinutes : 0;
        return (
          <Card key={subject.id} style={styles.subjectCard}>
            <View style={styles.subjectHeader}>
              <View style={[styles.plantWrap, { backgroundColor: colors.bgSurfaceMuted }]}><PlantGlyph species={subject.plantSpecies} color={subject.color} size={52} /></View>
              <View style={styles.subjectCopy}>
                <Text style={styles.subjectName}>{subject.name}</Text>
                <Text style={styles.subjectSpecies}>{displaySpecies(subject.plantSpecies)} · {subject.totalSessions} sessions</Text>
              </View>
              <Pressable accessibilityLabel={`Edit ${subject.name}`} onPress={() => editSubject(subject)} style={styles.iconButton}><Ionicons name="pencil" size={18} color={colors.primary} /></Pressable>
              <Pressable accessibilityLabel={`Delete ${subject.name}`} disabled={deletingId === subject.id} onPress={() => void deleteSubject(subject)} style={styles.iconButton}><Ionicons name="trash-outline" size={18} color={colors.danger} /></Pressable>
            </View>
            <View style={styles.weeklyRow}><Text style={styles.weeklyLabel}>Weekly progress</Text><Text style={styles.weeklyValue}>{formatMinutes(subject.weeklyCompletedMinutes)} / {formatMinutes(subject.weeklyGoalMinutes)}</Text></View>
            <ProgressBar progress={progress} color={subject.color} />
            <Text style={styles.goalCaption}>{progress >= 1 ? 'Weekly goal reached—wonderful work!' : `${Math.max(0, Math.ceil(subject.weeklyGoalMinutes - subject.weeklyCompletedMinutes))} minutes to this week’s goal`}</Text>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  formCard: { padding: spacing.lg },
  formHeadingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.lg },
  formIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.bgMintAccent, alignItems: 'center', justifyContent: 'center' },
  formHeadingCopy: { flex: 1 },
  formTitle: { color: colors.textPrimary, fontSize: 19, fontWeight: '800' },
  formSubtitle: { color: colors.textSecondary, fontSize: 12, lineHeight: 18, marginTop: 3 },
  inputLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: '600', marginBottom: 9 },
  colorRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 9, marginBottom: spacing.lg },
  colorSwatch: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'transparent' },
  colorSwatchSelected: { borderColor: colors.bgMintAccent },
  speciesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.lg },
  speciesOption: { width: '31%', flexGrow: 1, minWidth: 90, alignItems: 'center', backgroundColor: colors.bgSurfaceMuted, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderSubtle, paddingVertical: 10, paddingHorizontal: 5 },
  speciesOptionSelected: { borderColor: colors.primary, backgroundColor: colors.bgMintAccent },
  speciesText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600', marginTop: 2 },
  speciesTextSelected: { color: colors.primaryDark, fontWeight: '700' },
  formActions: { flexDirection: 'row', gap: 9 },
  formAction: { flex: 1 },
  subjectCard: { padding: spacing.md },
  subjectHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  plantWrap: { width: 60, height: 60, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  subjectCopy: { flex: 1 },
  subjectName: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  subjectSpecies: { color: colors.textSecondary, fontSize: 11, marginTop: 4 },
  iconButton: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.bgSurfaceMuted, alignItems: 'center', justifyContent: 'center' },
  weeklyRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: spacing.md, marginBottom: 8 },
  weeklyLabel: { color: colors.textSecondary, fontSize: 12 },
  weeklyValue: { color: colors.textPrimary, fontSize: 12, fontWeight: '700' },
  goalCaption: { color: colors.textMuted, fontSize: 10, marginTop: 7 },
});
