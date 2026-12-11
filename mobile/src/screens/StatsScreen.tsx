import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../api/client';
import { Button, Card, EmptyState, ErrorBanner, FormInput, LoadingView, ProgressBar, Screen, SectionHeader, confirmAction } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useFocusData } from '../context/DataContext';
import { colors, radius, spacing } from '../theme';
import { FocusSession } from '../types';
import { formatDateTime, formatMinutes, formatSessionDuration } from '../utils/format';

export function StatsScreen() {
  const { user, signOut, apiUrl, updateApiUrl } = useAuth();
  const { sessions, summary, loading, refreshing, error: dataError, refreshData } = useFocusData();
  const [apiExpanded, setApiExpanded] = useState(false);
  const [apiDraft, setApiDraft] = useState(apiUrl);
  const [apiMessage, setApiMessage] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<number | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [requestError, setRequestError] = useState('');
  const [editError, setEditError] = useState('');

  useEffect(() => setApiDraft(apiUrl), [apiUrl]);

  async function saveApiUrl() {
    setApiMessage('');
    setRequestError('');
    try {
      await updateApiUrl(apiDraft);
      await refreshData();
      setApiMessage('API address saved and data refreshed.');
      setApiExpanded(false);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to save the API address.');
    }
  }

  function beginNoteEdit(session: FocusSession) {
    setEditingNoteId(session.id);
    setNoteDraft(session.note);
    setEditError('');
  }

  async function saveNote(sessionId: number) {
    setSavingNote(true);
    setEditError('');
    try {
      await apiRequest(`/sessions/${sessionId}`, { method: 'PATCH', body: { note: noteDraft.trim() } });
      setEditingNoteId(null);
      await refreshData();
    } catch (error) {
      setEditError(error instanceof Error ? error.message : 'Unable to update this note.');
    } finally {
      setSavingNote(false);
    }
  }

  async function deleteSession(session: FocusSession) {
    const confirmed = await confirmAction('Delete this focus log?', `${session.subjectName} · ${formatSessionDuration(session.actualSeconds)} will no longer appear in your stats or planet.`);
    if (!confirmed) return;
    setDeletingId(session.id);
    setRequestError('');
    try {
      await apiRequest(`/sessions/${session.id}`, { method: 'DELETE' });
      if (editingNoteId === session.id) setEditingNoteId(null);
      await refreshData();
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : 'Unable to delete this session.');
    } finally {
      setDeletingId(null);
    }
  }

  const metrics = [
    { label: 'Total Sessions', value: String(summary?.totalSessions || 0), icon: 'leaf' },
    { label: 'Focused Time', value: formatMinutes(summary?.totalFocusedMinutes || 0), icon: 'time' },
    { label: 'Completion Rate', value: `${summary?.completionRate || 0}%`, icon: 'checkmark-circle' },
    { label: 'Longest Streak', value: `${summary?.longestStreakDays || 0}d`, icon: 'trophy' },
    { label: 'Plants Grown', value: String(summary?.plantsGrown || 0), icon: 'flower' },
    { label: 'Current Streak', value: `${summary?.currentStreakDays || 0}d`, icon: 'flame' },
  ] as const;
  const dailyMinutes = summary?.dailyMinutes || [];
  const maxDailyMinutes = Math.max(1, ...dailyMinutes.map((day) => day.minutes));
  const breakdown = summary?.subjectBreakdown || [];
  const maxSubjectMinutes = Math.max(1, ...breakdown.map((item) => item.minutes));
  const initials = (user?.name || 'FF').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  return (
    <Screen title="Stats & Logs" eyebrow="NOTICE YOUR RHYTHM" subtitle="Small sessions become meaningful patterns over time." refreshing={refreshing} onRefresh={() => void refreshData()}>
      <ErrorBanner message={requestError || dataError} />
      {apiMessage ? <View style={styles.apiSuccess}><Text style={styles.apiSuccessText}>{apiMessage}</Text></View> : null}
      <Card style={styles.profileCard}>
        <View style={styles.profileRow}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{initials}</Text></View>
          <View style={styles.profileCopy}><Text style={styles.profileName}>{user?.name || 'FlipFocus Gardener'}</Text><Text style={styles.profileEmail}>{user?.email}</Text></View>
          <Pressable accessibilityRole="button" onPress={() => void signOut()} style={styles.logoutButton}><Ionicons name="log-out-outline" size={17} color={colors.primaryDark} /><Text style={styles.logoutText}>Log out</Text></Pressable>
        </View>
        <View style={styles.profileDivider} />
        <Pressable onPress={() => setApiExpanded((value) => !value)} style={styles.apiToggle}>
          <Ionicons name="settings-outline" size={17} color={colors.textSecondary} />
          <View style={styles.apiToggleCopy}><Text style={styles.apiToggleTitle}>API address</Text><Text style={styles.apiValue} numberOfLines={1}>{apiUrl}</Text></View>
          <Ionicons name={apiExpanded ? 'chevron-up' : 'chevron-down'} size={17} color={colors.textSecondary} />
        </Pressable>
        {apiExpanded ? (
          <View style={styles.apiEditor}>
            <FormInput label="Custom API Base URL" value={apiDraft} onChangeText={setApiDraft} autoCapitalize="none" keyboardType="url" placeholder="http://192.168.1.10:4000/api" />
            <Text style={styles.apiHint}>For a physical phone, use your computer’s reachable IP address instead of localhost.</Text>
            <Button label="Save & Refresh" onPress={() => void saveApiUrl()} variant="secondary" />
          </View>
        ) : null}
      </Card>

      {loading && !summary ? <LoadingView label="Finding your focus patterns…" /> : (
        <>
          <SectionHeader title="At a Glance" caption="Your complete focus journey" />
          <View style={styles.metricGrid}>
            {metrics.map((metric) => (
              <View key={metric.label} style={styles.metricTile}>
                <View style={styles.metricIcon}><Ionicons name={metric.icon} size={19} color={colors.primary} /></View>
                <Text style={styles.metricValue}>{metric.value}</Text>
                <Text style={styles.metricLabel}>{metric.label}</Text>
              </View>
            ))}
          </View>

          <Card style={styles.chartCard}>
            <SectionHeader title="Last 7 Days" caption="Focused minutes per day" />
            {dailyMinutes.length ? (
              <View style={styles.chartArea}>
                <View style={[styles.chartLine, { top: 20 }]} />
                <View style={[styles.chartLine, { top: 76 }]} />
                <View style={[styles.chartLine, { top: 132 }]} />
                {dailyMinutes.map((day) => {
                  const barHeight = day.minutes ? Math.max(8, (day.minutes / maxDailyMinutes) * 112) : 4;
                  return (
                    <View key={day.date} style={styles.barColumn}>
                      <Text style={styles.barValue}>{day.minutes || ''}</Text>
                      <View style={styles.barTrack}><View style={[styles.bar, { height: barHeight, backgroundColor: day.minutes ? colors.primary : colors.borderSubtle }]} /></View>
                      <Text style={styles.barLabel}>{day.label}</Text>
                    </View>
                  );
                })}
              </View>
            ) : <EmptyState title="No daily data yet" message="Complete a session to start your seven-day chart." />}
          </Card>

          <Card>
            <SectionHeader title="Time by Subject" caption="Where your attention has been going" />
            {breakdown.length ? breakdown.map((item) => (
              <View key={item.subjectId} style={styles.breakdownRow}>
                <View style={styles.breakdownHeader}><View style={styles.breakdownNameWrap}><View style={[styles.breakdownDot, { backgroundColor: item.color }]} /><Text style={styles.breakdownName}>{item.name}</Text></View><Text style={styles.breakdownValue}>{formatMinutes(item.minutes)}</Text></View>
                <ProgressBar progress={item.minutes / maxSubjectMinutes} color={item.color} height={7} />
                <Text style={styles.breakdownCaption}>{item.sessions} sessions</Text>
              </View>
            )) : <EmptyState title="No subject breakdown yet" message="Your focused minutes will be grouped by subject here." />}
          </Card>
        </>
      )}

      <SectionHeader title="Focus History" caption={`${sessions.length} recorded ${sessions.length === 1 ? 'session' : 'sessions'}`} />
      {!sessions.length && !loading ? <Card><EmptyState title="No focus logs yet" message="Your completed and interrupted sessions will appear here." /></Card> : null}
      {sessions.map((session) => (
        <Card key={session.id} style={styles.logCard}>
          <View style={styles.logHeader}>
            <View style={[styles.logDot, { backgroundColor: session.status === 'completed' ? session.subjectColor : colors.warning }]} />
            <View style={styles.logCopy}><Text style={styles.logTitle}>{session.subjectName}</Text><Text style={styles.logDate}>{formatDateTime(session.startedAt)}</Text></View>
            <View style={[styles.logStatus, session.status === 'interrupted' && styles.logStatusInterrupted]}><Text style={[styles.logStatusText, session.status === 'interrupted' && styles.logStatusTextInterrupted]}>{session.status}</Text></View>
          </View>
          <Text style={styles.logDuration}>{formatSessionDuration(session.actualSeconds)} focused · {session.plannedMinutes}m planned</Text>
          {editingNoteId === session.id ? (
            <View style={styles.noteEditor}>
              <FormInput label="Reflection note" value={noteDraft} onChangeText={setNoteDraft} multiline maxLength={500} placeholder="Add a one-sentence reflection…" />
              <ErrorBanner message={editError} />
              <View style={styles.noteActions}><Button label="Cancel" onPress={() => setEditingNoteId(null)} variant="ghost" style={styles.noteAction} /><Button label="Save Note" onPress={() => void saveNote(session.id)} loading={savingNote} style={styles.noteAction} /></View>
            </View>
          ) : (
            <>
              <Text style={session.note ? styles.logNote : styles.logNoteEmpty}>{session.note || 'No reflection note yet.'}</Text>
              <View style={styles.logActions}>
                <Pressable onPress={() => beginNoteEdit(session)} style={styles.logAction}><Ionicons name="create-outline" size={16} color={colors.primary} /><Text style={styles.editText}>{session.note ? 'Edit note' : 'Add note'}</Text></Pressable>
                <Pressable disabled={deletingId === session.id} onPress={() => void deleteSession(session)} style={styles.logAction}><Ionicons name="trash-outline" size={16} color={colors.danger} /><Text style={styles.deleteText}>{deletingId === session.id ? 'Deleting…' : 'Delete'}</Text></Pressable>
              </View>
            </>
          )}
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  apiSuccess: { backgroundColor: colors.bgMintAccent, borderRadius: radius.md, padding: 11, marginBottom: spacing.md },
  apiSuccessText: { color: colors.primaryDark, fontSize: 12, textAlign: 'center' },
  profileCard: { padding: spacing.md },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  avatarText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  profileCopy: { flex: 1 },
  profileName: { color: colors.textPrimary, fontSize: 16, fontWeight: '700' },
  profileEmail: { color: colors.textSecondary, fontSize: 11, marginTop: 3 },
  logoutButton: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.bgMintAccent, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 8 },
  logoutText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  profileDivider: { height: 1, backgroundColor: colors.borderSubtle, marginVertical: 12 },
  apiToggle: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  apiToggleCopy: { flex: 1 },
  apiToggleTitle: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  apiValue: { color: colors.textMuted, fontSize: 10, marginTop: 2 },
  apiEditor: { marginTop: spacing.md },
  apiHint: { color: colors.textMuted, fontSize: 11, lineHeight: 17, marginTop: -6, marginBottom: 12 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: spacing.md },
  metricTile: { width: '31.5%', flexGrow: 1, minHeight: 128, backgroundColor: colors.bgSurface, borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: radius.md, padding: 12, alignItems: 'center', justifyContent: 'center' },
  metricIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.bgMintAccent, alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  metricValue: { color: colors.textPrimary, fontSize: 22, fontWeight: '800' },
  metricLabel: { color: colors.textSecondary, fontSize: 10, lineHeight: 14, textAlign: 'center', marginTop: 4 },
  chartCard: { paddingBottom: spacing.md },
  chartArea: { height: 182, flexDirection: 'row', alignItems: 'flex-end', gap: 6, paddingTop: 12 },
  chartLine: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: colors.borderSubtle, opacity: 0.7 },
  barColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end', zIndex: 1 },
  barValue: { height: 18, color: colors.textSecondary, fontSize: 9 },
  barTrack: { height: 116, width: '62%', maxWidth: 28, justifyContent: 'flex-end', borderRadius: 7, overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 7 },
  barLabel: { color: colors.textSecondary, fontSize: 10, marginTop: 7 },
  breakdownRow: { marginBottom: spacing.md },
  breakdownHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 7 },
  breakdownNameWrap: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  breakdownDot: { width: 8, height: 8, borderRadius: 4 },
  breakdownName: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  breakdownValue: { color: colors.textPrimary, fontSize: 12, fontWeight: '700' },
  breakdownCaption: { color: colors.textMuted, fontSize: 10, marginTop: 5 },
  logCard: { padding: spacing.md },
  logHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  logCopy: { flex: 1 },
  logTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  logDate: { color: colors.textMuted, fontSize: 10, marginTop: 3 },
  logStatus: { borderRadius: radius.pill, backgroundColor: colors.bgMintAccent, paddingHorizontal: 8, paddingVertical: 4 },
  logStatusInterrupted: { backgroundColor: '#FFF0D5' },
  logStatusText: { color: colors.primaryDark, fontSize: 9, fontWeight: '700', textTransform: 'capitalize' },
  logStatusTextInterrupted: { color: colors.warning },
  logDuration: { color: colors.textSecondary, fontSize: 11, marginTop: 10 },
  logNote: { color: colors.textPrimary, fontSize: 13, lineHeight: 20, backgroundColor: colors.bgSurfaceMuted, borderRadius: 12, padding: 11, marginTop: 10 },
  logNoteEmpty: { color: colors.textMuted, fontSize: 12, fontStyle: 'italic', marginTop: 10 },
  logActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 18, marginTop: 12 },
  logAction: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 3 },
  editText: { color: colors.primary, fontSize: 11, fontWeight: '600' },
  deleteText: { color: colors.danger, fontSize: 11, fontWeight: '600' },
  noteEditor: { marginTop: spacing.md },
  noteActions: { flexDirection: 'row', gap: 9 },
  noteAction: { flex: 1 },
});
