import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { apiRequest } from '../api/client';
import { useFocusData } from '../context/DataContext';
import { colors, radius, shadows, type } from '../theme';
import { FocusSession } from '../types';
import { Button, ErrorBanner } from './ui';

type SessionDraft = Pick<FocusSession, 'subjectId' | 'plannedMinutes' | 'actualSeconds' | 'status' | 'startedAt' | 'endedAt'>;

function dateLine(iso: string) {
  const date = new Date(iso);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('/');
}

function durationLine(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [
    minutes ? `${minutes} minute${minutes === 1 ? '' : 's'}` : '',
    rest ? `${rest} second${rest === 1 ? '' : 's'}` : '',
  ].filter(Boolean).join(' ');
}

export function SessionPostcard({ session, subject, onSaved }: { session: SessionDraft; subject: string; onSaved: () => void }) {
  const insets = useSafeAreaInsets();
  const { refreshData } = useFocusData();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const interrupted = session.status === 'interrupted';

  async function save() {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError('');
    try {
      await apiRequest<{ session: FocusSession }>('/sessions', {
        method: 'POST', body: { ...session, note: note.trim() },
      });
      await refreshData();
      onSaved();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save your reflection. Try again.');
      submitting.current = false;
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.paper}>
          <View style={styles.row}>
            <Text style={styles.date}>{dateLine(session.endedAt)}</Text>
            <Text style={[styles.result, interrupted && styles.interrupted]}>{interrupted ? 'Interrupted' : 'Completed'}</Text>
          </View>
          <Text style={styles.summary}>Spent {durationLine(session.actualSeconds)} on {subject}</Text>
          <View>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {[0, 1, 2].map(i => <View key={i} style={styles.rule} />)}
            </View>
            <TextInput
              accessibilityLabel="Reflection"
              placeholder={interrupted ? 'What got in the way?' : 'What did you learn?'}
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.primary}
              multiline
              maxLength={500}
              value={note}
              onChangeText={setNote}
              editable={!saving}
              style={styles.note}
            />
          </View>
          <ErrorBanner message={error} />
          <Button label="Continue" onPress={save} loading={saving} style={styles.continue} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { alignItems: 'center', paddingHorizontal: 18 },
  paper: {
    ...shadows.floating, width: '100%', maxWidth: 430, backgroundColor: 'rgba(255,255,249,.96)',
    borderRadius: radius.lg, padding: 22, borderColor: colors.bgSurface, borderWidth: 1,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: colors.borderSubtle },
  date: { ...type.journal, fontSize: 15, color: colors.textSecondary, fontVariant: ['tabular-nums'] },
  result: { ...type.label, color: colors.primary, fontSize: 13 },
  interrupted: { color: colors.warningInk },
  summary: { ...type.journal, borderBottomWidth: 1, borderColor: colors.borderSubtle },
  note: { ...type.journal, padding: 0, height: 96, textAlignVertical: 'top', marginBottom: 16 },
  rule: { height: 32, borderBottomWidth: 1, borderColor: colors.borderSubtle },
  continue: { alignSelf: 'flex-end', paddingHorizontal: 28 },
});
