import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../api/client';
import { useFocusData } from '../context/DataContext';
import { colors, type } from '../theme';
import { FocusSession } from '../types';
import { formatSessionDuration } from '../utils/format';
import { MemoryCard } from './MemoryCard';
import { Button, confirmAction, EmptyState, ErrorBanner, FormInput } from './ui';

function Record({ session }: { session: FocusSession }) {
  const { refreshData } = useFocusData();
  const [draft, setDraft] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const editing = draft !== undefined;

  async function update(method: 'DELETE' | 'PATCH') {
    if (busy) return;
    if (method === 'DELETE') {
      const confirmed = await confirmAction('Delete this record?',
        `${session.subjectName} · ${formatSessionDuration(session.actualSeconds)} will be removed from your stats and planet.`);
      if (!confirmed) return;
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/sessions/${session.id}`, {
        method, body: method === 'PATCH' ? { note: draft?.trim() } : undefined,
      });
      await refreshData();
      setDraft(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to update this record.');
    } finally {
      setBusy(false);
    }
  }

  const editLabel = session.note ? 'Edit note' : 'Add note';
  return (
    <MemoryCard session={session} editing={editing}>
      <ErrorBanner message={error} />
      {editing ? (
        <View style={styles.editor}>
          <FormInput label="Reflection" multiline maxLength={500} value={draft} onChangeText={setDraft} editable={!busy} />
          <View style={styles.buttons}>
            <Button label="Cancel" variant="ghost" disabled={busy} onPress={() => { setDraft(undefined); setError(''); }} />
            <Button label="Save Note" loading={busy} onPress={() => update('PATCH')} />
          </View>
        </View>
      ) : (
        <View style={styles.buttons}>
          <Pressable accessibilityRole="button" accessibilityLabel={editLabel} disabled={busy} onPress={() => setDraft(session.note)} style={styles.action}>
            <Ionicons name="create-outline" size={17} color={colors.primary} />
            <Text style={styles.edit}>{editLabel}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Delete record" disabled={busy} onPress={() => update('DELETE')} style={styles.action}>
            <Ionicons name="trash-outline" size={16} color={colors.warningInk} />
            <Text style={styles.remove}>{busy ? 'Deleting…' : 'Delete'}</Text>
          </Pressable>
        </View>
      )}
    </MemoryCard>
  );
}

export function Records({ sessions }: { sessions: FocusSession[] }) {
  const [count, setCount] = useState(10);
  if (!sessions.length) return <EmptyState title="Your journal is empty" message="Your first focus session will appear here." />;
  return (
    <>
      {sessions.slice(0, count).map(session => <Record key={session.id} session={session} />)}
      {sessions.length > count && <Button label="Older records" variant="secondary" onPress={() => setCount(count + 10)} />}
    </>
  );
}

const styles = StyleSheet.create({
  editor: { paddingTop: 12 },
  buttons: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 42, marginBottom: -8, marginTop: 4 },
  edit: { ...type.label, color: colors.primary, fontSize: 13 },
  remove: { ...type.label, color: colors.warningInk, fontSize: 13 },
});
