import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { apiRequest } from '../api/client';
import { useFocusData } from '../context/DataContext';
import { colors, plantColor, radius, shadows, subjectColors, type } from '../theme';
import { PlantSpecies, Subject } from '../types';
import { displaySpecies } from '../utils/format';
import { PlantGlyph } from './PlantGlyph';
import { Button, ErrorBanner, FormInput, IconButton } from './ui';

const plants: PlantSpecies[] = ['monstera', 'fern', 'sprout', 'cactus', 'bonsai', 'bamboo'];
const shades = ['Forest', 'Meadow', 'Grass', 'Pine', 'Olive', 'Moss'];

export function SubjectSheet({ subject, close }: { subject: Subject | null; close: () => void }) {
  const { refreshData } = useFocusData();
  const { top, bottom } = useSafeAreaInsets();
  const compact = useWindowDimensions().height - top - bottom < 630;
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [name, setName] = useState(subject?.name ?? '');
  const [goal, setGoal] = useState(String(subject?.weeklyGoalMinutes ?? 120));
  const [color, setColor] = useState(subject?.color ?? subjectColors[0]);
  const [plant, setPlant] = useState<PlantSpecies>(subject?.plantSpecies ?? 'monstera');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    const weeklyGoalMinutes = Number(goal);
    const issues: Record<string, string> = {};
    if (!name.trim() || name.trim().length > 50) issues.name = 'Enter a name with 1–50 characters.';
    if (!/^\d+$/.test(goal.trim()) || weeklyGoalMinutes < 10 || weeklyGoalMinutes > 2400) {
      issues.goal = 'Enter a whole number from 10 to 2400.';
    }
    setErrors(issues);
    if (Object.keys(issues).length) {
      scroll.current?.scrollTo({ y: 0 });
      return;
    }
    setSaving(true);
    try {
      await apiRequest(subject ? `/subjects/${subject.id}` : '/subjects', {
        method: subject ? 'PUT' : 'POST',
        body: { name: name.trim(), weeklyGoalMinutes, color, plantSpecies: plant },
      });
      await refreshData();
      close();
    } catch (error) {
      setErrors({ request: error instanceof Error ? error.message : 'Unable to save this subject.' });
      setSaving(false);
      scroll.current?.scrollTo({ y: 0 });
    }
  }

  return (
    <Modal animationType="slide" transparent onRequestClose={() => { if (!saving) close(); }}>
      <KeyboardAvoidingView style={[styles.backdrop, { paddingTop: top + 10 }]} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} accessible={false} disabled={saving} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: Math.max(16, bottom) }]}>
          <View style={[styles.header, compact && { paddingVertical: 9 }]}>
            <Text style={styles.title}>{subject ? 'Edit Subject' : 'New Subject'}</Text>
            <IconButton label="Close form" icon="close" onPress={close} disabled={saving} />
          </View>
          <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.form}>
            <ErrorBanner message={errors.request} />
            <FormInput label="Subject name" value={name} onChangeText={setName} error={errors.name} placeholder="e.g. Creative Writing" maxLength={50} />
            <FormInput label="Weekly goal (minutes)" value={goal} onChangeText={setGoal} error={errors.goal} keyboardType="number-pad" />
            <Text style={type.label}>Theme color</Text>
            <View style={[styles.palette, compact && { marginBottom: 6 }]}>
              {subjectColors.map((shade, i) => (
                <Pressable key={shade} accessibilityRole="radio" accessibilityState={{ checked: color === shade }}
                  accessibilityLabel={shades[i]} onPress={() => setColor(shade)} style={styles.swatchTarget}>
                  <View style={[styles.swatch, { backgroundColor: shade }, color === shade && styles.checked]}>
                    {color === shade && <Ionicons name="checkmark" size={20} color={colors.bgSurface} />}
                  </View>
                </Pressable>
              ))}
            </View>
            <Text style={type.label}>Plant species</Text>
            <View style={styles.grid}>
              {plants.map(item => (
                <Pressable key={item} accessibilityRole="radio" accessibilityLabel={displaySpecies(item)}
                  accessibilityState={{ checked: plant === item }} onPress={() => setPlant(item)}
                  style={[styles.tile, compact && { paddingVertical: 4 }, plant === item && styles.active]}>
                  <PlantGlyph species={item} size={compact ? 34 : 46} color={plantColor(color)} />
                  <Text style={styles.species}>{displaySpecies(item)}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <Button label={subject ? 'Save Changes' : 'Create Subject'} onPress={save} loading={saving} style={styles.save} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(19,53,32,.32)' },
  sheet: { ...shadows.drawer, width: '100%', maxWidth: 540, maxHeight: '100%', backgroundColor: colors.bgSurface, borderTopLeftRadius: radius.drawer, borderTopRightRadius: radius.drawer },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 18 },
  title: { ...type.title, fontSize: 24 },
  form: { paddingHorizontal: 20, paddingBottom: 16 },
  palette: { flexDirection: 'row', marginTop: 6, marginBottom: 14 },
  swatchTarget: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 34, height: 34, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  checked: { borderColor: colors.bgSurface, borderWidth: 2, boxShadow: '0 0 0 2px #7EC08E' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tile: { flexBasis: '30%', flexGrow: 1, alignItems: 'center', gap: 4, paddingVertical: 8, backgroundColor: colors.bgCanvas, borderRadius: radius.md, borderColor: colors.borderSubtle, borderWidth: 1 },
  active: { backgroundColor: colors.bgMintAccent, borderColor: colors.primary },
  species: { ...type.label, fontSize: 12 },
  save: { marginHorizontal: 20, marginTop: 8 },
});
