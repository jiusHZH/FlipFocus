import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../api/client';
import { PlantGlyph } from '../components/PlantGlyph';
import { Button, Card, EmptyState, ErrorBanner, FormInput, IconButton, LoadingView, ProgressBar, Screen, confirmAction } from '../components/ui';
import { useFocusData } from '../context/DataContext';
import { colors, radius, shadows, spacing, subjectColors, type } from '../theme';
import { PlantSpecies, Subject } from '../types';
import { displaySpecies, formatMinutes } from '../utils/format';

const speciesOptions: PlantSpecies[] = ['monstera', 'fern', 'sprout', 'cactus', 'bonsai', 'bamboo'];

export function SubjectsScreen() {
  const { subjects, loading, refreshing, error: dataError, refreshData } = useFocusData();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('120');
  const [color, setColor] = useState(subjectColors[0]);
  const [species, setSpecies] = useState<PlantSpecies>('monstera');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [requestError, setRequestError] = useState('');

  const completedGoals = subjects.filter((s) => s.weeklyGoalMinutes > 0 && s.weeklyCompletedMinutes >= s.weeklyGoalMinutes).length;
  const weeklyMinutesTotal = subjects.reduce((sum, s) => sum + s.weeklyCompletedMinutes, 0);

  function openCreateSheet() {
    setEditingId(null);
    setName('');
    setGoal('120');
    setColor(subjectColors[0]);
    setSpecies('monstera');
    setErrors({});
    setRequestError('');
    setSheetOpen(true);
  }

  function openEditSheet(subject: Subject) {
    setEditingId(subject.id);
    setName(subject.name);
    setGoal(String(subject.weeklyGoalMinutes));
    setColor(subjectColors.includes(subject.color) ? subject.color : subjectColors[0]);
    setSpecies(subject.plantSpecies);
    setErrors({});
    setRequestError('');
    setSheetOpen(true);
  }

  function closeSheet() {
    if (saving) return;
    setSheetOpen(false);
    setErrors({});
    setRequestError('');
  }

  async function saveSubject() {
    const nextErrors: Record<string, string> = {};
    const weeklyGoalMinutes = Number(goal);
    if (!name.trim() || name.trim().length > 50) nextErrors.name = 'Enter a subject name (1–50 characters).';
    if (!Number.isInteger(weeklyGoalMinutes) || weeklyGoalMinutes < 10 || weeklyGoalMinutes > 2400) {
      nextErrors.goal = 'Enter a whole number from 10 to 2400 minutes.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    setRequestError('');
    const body = { name: name.trim(), weeklyGoalMinutes, color, plantSpecies: species };
    try {
      if (editingId) await apiRequest<{ subject: Subject }>(`/subjects/${editingId}`, { method: 'PUT', body });
      else await apiRequest<{ subject: Subject }>('/subjects', { method: 'POST', body });
      setSheetOpen(false);
      setEditingId(null);
      await refreshData();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to save this subject.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteSubject(subject: Subject) {
    const confirmed = await confirmAction(
      'Delete this subject?',
      `"${subject.name}" and its linked focus sessions will be removed. This cannot be undone.`,
    );
    if (!confirmed) return;
    setDeletingId(subject.id);
    setRequestError('');
    try {
      await apiRequest(`/subjects/${subject.id}`, { method: 'DELETE' });
      if (editingId === subject.id) setSheetOpen(false);
      await refreshData();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to delete this subject.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Screen
      title="Subjects"
      subtitle="Pair each course with a plant species and weekly study goal."
      refreshing={refreshing}
      onRefresh={() => void refreshData()}
      headerRight={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New Subject"
          onPress={openCreateSheet}
          style={({ pressed }) => [styles.addPill, pressed && styles.pressed]}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={styles.addPillText}>New Subject</Text>
        </Pressable>
      }
    >
      <ErrorBanner message={sheetOpen ? '' : requestError || dataError} />

      <Card style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{subjects.length}</Text>
          <Text style={styles.summaryLabel}>Active Subjects</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{formatMinutes(weeklyMinutesTotal)}</Text>
          <Text style={styles.summaryLabel}>This Week</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{completedGoals}/{subjects.length}</Text>
          <Text style={styles.summaryLabel}>Goals Met</Text>
        </View>
      </Card>

      {loading && !subjects.length ? <LoadingView label="Loading your subjects…" /> : null}

      {!loading && !subjects.length ? (
        <Card style={styles.emptyCard}>
          <EmptyState
            title="Your study garden is ready"
            message="Create your first subject to pick a weekly goal and matching botanical species."
          />
          <Button label="Create First Subject" onPress={openCreateSheet} style={styles.emptyButton} />
        </Card>
      ) : null}

      {subjects.map((subject) => {
        const progress = subject.weeklyGoalMinutes ? subject.weeklyCompletedMinutes / subject.weeklyGoalMinutes : 0;
        const pct = Math.min(100, Math.round(progress * 100));
        const remaining = Math.max(0, Math.ceil(subject.weeklyGoalMinutes - subject.weeklyCompletedMinutes));
        return (
          <Card key={subject.id} style={styles.subjectCard}>
            <View style={styles.subjectHeader}>
              <View style={[styles.plantTray, { borderColor: subject.color + '44' }]}>
                <PlantGlyph species={subject.plantSpecies} color={subject.color} size={48} />
              </View>
              <View style={styles.subjectCopy}>
                <View style={styles.nameRow}>
                  <View style={[styles.colorDot, { backgroundColor: subject.color }]} />
                  <Text style={styles.subjectName} numberOfLines={1}>{subject.name}</Text>
                </View>
                <Text style={styles.subjectMeta}>
                  {displaySpecies(subject.plantSpecies)} · {subject.totalSessions} {subject.totalSessions === 1 ? 'session' : 'sessions'}
                </Text>
              </View>
              <View style={styles.cardActions}>
                <IconButton icon="pencil" label={`Edit ${subject.name}`} onPress={() => openEditSheet(subject)} />
                <IconButton
                  icon="trash-outline"
                  label={`Delete ${subject.name}`}
                  destructive
                  disabled={deletingId === subject.id}
                  onPress={() => void deleteSubject(subject)}
                />
              </View>
            </View>

            <View style={styles.progressBlock}>
              <View style={styles.weeklyRow}>
                <Text style={styles.weeklyLabel}>Weekly progress</Text>
                <Text style={styles.weeklyValue}>
                  {formatMinutes(subject.weeklyCompletedMinutes)} / {formatMinutes(subject.weeklyGoalMinutes)} ({pct}%)
                </Text>
              </View>
              <ProgressBar progress={progress} color={subject.color} height={8} />
              <Text style={styles.goalCaption}>
                {progress >= 1 ? 'Weekly goal reached — well done.' : `${remaining} min remaining for this week`}
              </Text>
            </View>
          </Card>
        );
      })}

      <Modal visible={sheetOpen} transparent animationType="fade" onRequestClose={closeSheet}>
        <View style={styles.modalBackdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={closeSheet} />
          <View style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderCopy}>
                <Text style={styles.sheetTitle}>{editingId ? 'Edit Subject' : 'Add a Subject'}</Text>
                <Text style={styles.sheetSubtitle}>
                  {editingId ? 'Adjust its weekly target or plant identity.' : 'Assign a color and plant to grow during study sessions.'}
                </Text>
              </View>
              <IconButton icon="close" label="Close form" onPress={closeSheet} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.sheetBody}>
              <ErrorBanner message={requestError} />
              <FormInput
                label="Subject name"
                value={name}
                onChangeText={setName}
                placeholder="e.g. Mobile Development"
                maxLength={50}
                error={errors.name}
              />
              <FormInput
                label="Weekly goal (minutes)"
                value={goal}
                onChangeText={setGoal}
                placeholder="120"
                keyboardType="number-pad"
                error={errors.goal}
              />

              <Text style={styles.fieldHeading}>Theme color</Text>
              <View style={styles.colorRow}>
                {subjectColors.map((item) => (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityLabel={`Select color ${item}`}
                    onPress={() => setColor(item)}
                    style={[styles.colorSwatch, { backgroundColor: item }, color === item && styles.colorSwatchSelected]}
                  >
                    {color === item ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldHeading}>Plant species</Text>
              <View style={styles.speciesGrid}>
                {speciesOptions.map((item) => {
                  const active = species === item;
                  return (
                    <Pressable
                      key={item}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSpecies(item)}
                      style={[styles.speciesOption, active && styles.speciesOptionSelected]}
                    >
                      <PlantGlyph species={item} color={color} size={42} />
                      <Text style={[styles.speciesText, active && styles.speciesTextSelected]}>{displaySpecies(item)}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.sheetActions}>
                <Button label="Cancel" onPress={closeSheet} variant="ghost" style={styles.sheetActionBtn} disabled={saving} />
                <Button
                  label={editingId ? 'Save Changes' : 'Create Subject'}
                  onPress={() => void saveSubject()}
                  loading={saving}
                  style={styles.sheetActionBtn}
                />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  addPill: {
    ...shadows.floating,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  addPillText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.8 },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBFFF9',
    borderColor: colors.sage,
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  summaryItem: { flex: 1, alignItems: 'center', gap: 2 },
  summaryValue: { color: colors.primaryDark, fontSize: 19, fontWeight: '800' },
  summaryLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '500' },
  summaryDivider: { width: 1, height: 28, backgroundColor: colors.borderSubtle },
  emptyCard: { alignItems: 'center', paddingBottom: spacing.lg },
  emptyButton: { minWidth: 200 },
  subjectCard: { backgroundColor: '#FFFFFC', padding: spacing.md },
  subjectHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  plantTray: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: colors.bgSurfaceMuted,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectCopy: { flex: 1, minWidth: 0 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  colorDot: { width: 9, height: 9, borderRadius: 5 },
  subjectName: { ...type.heading, fontSize: 16, fontWeight: '700', flex: 1 },
  subjectMeta: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  cardActions: { flexDirection: 'row', gap: 6 },
  progressBlock: { marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: colors.bgSurfaceMuted },
  weeklyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 7 },
  weeklyLabel: { color: colors.textSecondary, fontSize: 12 },
  weeklyValue: { color: colors.textPrimary, fontSize: 12, fontWeight: '700' },
  goalCaption: { color: colors.textMuted, fontSize: 11, marginTop: 6 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 46, 31, 0.36)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  sheetCard: {
    ...shadows.drawer,
    width: '100%',
    maxWidth: 460,
    maxHeight: '88%',
    backgroundColor: colors.bgSurface,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.lg,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: spacing.md },
  sheetHeaderCopy: { flex: 1 },
  sheetTitle: { color: colors.textPrimary, fontSize: 21, fontWeight: '800' },
  sheetSubtitle: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, marginTop: 3 },
  sheetBody: { paddingBottom: 4 },
  fieldHeading: { ...type.label, marginBottom: 9 },
  colorRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginBottom: spacing.md },
  colorSwatch: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'transparent',
  },
  colorSwatchSelected: { borderColor: colors.sage },
  speciesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing.lg },
  speciesOption: {
    width: '31%',
    flexGrow: 1,
    minWidth: 84,
    alignItems: 'center',
    backgroundColor: colors.bgSurfaceMuted,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.borderSubtle,
    paddingVertical: 10,
    paddingHorizontal: 6,
  },
  speciesOptionSelected: { borderColor: colors.primary, backgroundColor: colors.bgMintAccent },
  speciesText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600', marginTop: 2 },
  speciesTextSelected: { color: colors.primaryDark, fontWeight: '700' },
  sheetActions: { flexDirection: 'row', gap: 10 },
  sheetActionBtn: { flex: 1 },
});
