import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Accelerometer } from 'expo-sensors';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../api/client';
import { FocusCanvas, FocusVisualState } from '../components/FocusCanvas';
import { Button, Card, EmptyState, ErrorBanner, FormInput, Screen } from '../components/ui';
import { useFocusData } from '../context/DataContext';
import { colors, radius, spacing } from '../theme';
import { FocusSession, SessionStatus } from '../types';
import { formatClock } from '../utils/format';

const durations = [
  { id: '15', label: '15m', seconds: 15 * 60, plannedMinutes: 15 },
  { id: '25', label: '25m', seconds: 25 * 60, plannedMinutes: 25 },
  { id: '45', label: '45m', seconds: 45 * 60, plannedMinutes: 45 },
  { id: 'demo', label: '10s Demo', seconds: 10, plannedMinutes: 1 },
];

interface PendingSession {
  subjectId: number;
  plannedMinutes: number;
  actualSeconds: number;
  status: SessionStatus;
  startedAt: string;
  endedAt: string;
}

export function FocusScreen() {
  const { subjects, loading, error: dataError, refreshData, refreshing } = useFocusData();
  const [status, setStatus] = useState<FocusVisualState>('idle');
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [durationId, setDurationId] = useState('25');
  const duration = useMemo(() => durations.find((item) => item.id === durationId) || durations[1], [durationId]);
  const [remainingSeconds, setRemainingSeconds] = useState(duration.seconds);
  const [actualSeconds, setActualSeconds] = useState(0);
  const [graceSeconds, setGraceSeconds] = useState(5);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [pendingSession, setPendingSession] = useState<PendingSession | null>(null);
  const [reflectionVisible, setReflectionVisible] = useState(false);
  const [reflectionNote, setReflectionNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');
  const faceDown = useRef(false);

  const selectedSubject = subjects.find((subject) => subject.id === selectedSubjectId) || null;
  const active = status === 'armed' || status === 'focusing' || status === 'grace';

  useEffect(() => {
    if (!selectedSubjectId && subjects.length && !active) setSelectedSubjectId(subjects[0].id);
    if (selectedSubjectId && !subjects.some((subject) => subject.id === selectedSubjectId) && !active) {
      setSelectedSubjectId(subjects[0]?.id || null);
    }
  }, [subjects, selectedSubjectId, active]);

  useEffect(() => {
    if (!active) setRemainingSeconds(duration.seconds);
  }, [duration.seconds, active]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    if (status !== 'focusing' && status !== 'grace') {
      deactivateKeepAwake('flipfocus-session');
      return;
    }
    void activateKeepAwakeAsync('flipfocus-session').catch(() => undefined);
    return () => {
      void deactivateKeepAwake('flipfocus-session');
    };
  }, [status]);

  const armSession = useCallback(() => {
    if (!selectedSubjectId) {
      setError('Create or select a subject before starting.');
      return;
    }
    setError('');
    setSavedMessage('');
    setRemainingSeconds(duration.seconds);
    setActualSeconds(0);
    setGraceSeconds(5);
    setStartedAt(null);
    setPendingSession(null);
    setStatus('armed');
  }, [selectedSubjectId, duration.seconds]);

  const startFocus = useCallback(() => {
    setStartedAt(new Date().toISOString());
    setRemainingSeconds(duration.seconds);
    setActualSeconds(0);
    setGraceSeconds(5);
    setStatus('focusing');
  }, [duration.seconds]);

  const pickUp = useCallback(() => {
    if (status !== 'focusing') return;
    setGraceSeconds(5);
    setStatus('grace');
    if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
  }, [status]);

  const putDown = useCallback(() => {
    if (status === 'armed') startFocus();
    else if (status === 'grace') setStatus('focusing');
  }, [status, startFocus]);

  const finishSession = useCallback((result: SessionStatus) => {
    if (!selectedSubjectId || !['focusing', 'grace'].includes(status)) return;
    const endedAt = new Date().toISOString();
    const measuredSeconds = result === 'completed' ? duration.seconds : Math.max(1, actualSeconds);
    setPendingSession({
      subjectId: selectedSubjectId,
      plannedMinutes: duration.plannedMinutes,
      actualSeconds: measuredSeconds,
      status: result,
      startedAt: startedAt || new Date(Date.now() - measuredSeconds * 1000).toISOString(),
      endedAt,
    });
    setActualSeconds(measuredSeconds);
    setRemainingSeconds(result === 'completed' ? 0 : remainingSeconds);
    setReflectionNote('');
    setReflectionVisible(true);
    setStatus(result);
  }, [selectedSubjectId, status, duration, actualSeconds, startedAt, remainingSeconds]);

  useEffect(() => {
    if (status !== 'focusing' && status !== 'grace') return;
    const timer = setTimeout(() => {
      if (status === 'focusing') {
        if (remainingSeconds <= 1) finishSession('completed');
        else {
          setRemainingSeconds((value) => value - 1);
          setActualSeconds((value) => value + 1);
        }
      } else if (graceSeconds <= 1) {
        finishSession('interrupted');
      } else {
        setGraceSeconds((value) => value - 1);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [status, remainingSeconds, graceSeconds, finishSession]);

  useEffect(() => {
    if (!active || Platform.OS === 'web') return;
    let mounted = true;
    let subscription: { remove: () => void } | undefined;
    faceDown.current = false;
    async function listenForFlip() {
      try {
        const available = await Accelerometer.isAvailableAsync();
        if (!available || !mounted) return;
        Accelerometer.setUpdateInterval(250);
        subscription = Accelerometer.addListener(({ z }) => {
          const isFaceDown = z < -0.68;
          if (isFaceDown === faceDown.current) return;
          faceDown.current = isFaceDown;
          if (isFaceDown) putDown();
          else if (status === 'focusing') pickUp();
        });
      } catch {
        // Demo controls remain available when a device has no accelerometer.
      }
    }
    void listenForFlip();
    return () => {
      mounted = false;
      subscription?.remove();
    };
  }, [active, status, putDown, pickUp]);

  function selectDuration(id: string) {
    if (active) return;
    const next = durations.find((item) => item.id === id) || durations[1];
    setDurationId(next.id);
    setRemainingSeconds(next.seconds);
    setStatus('idle');
  }

  function handleMainAction() {
    if (status === 'idle' || status === 'completed' || status === 'interrupted') armSession();
    else if (status === 'armed') startFocus();
    else finishSession('interrupted');
  }

  async function saveReflection() {
    if (!pendingSession) return;
    setSaving(true);
    setError('');
    try {
      await apiRequest<{ session: FocusSession }>('/sessions', {
        method: 'POST',
        body: { ...pendingSession, note: reflectionNote.trim() },
      });
      await refreshData();
      setReflectionVisible(false);
      setPendingSession(null);
      setStatus('idle');
      setRemainingSeconds(duration.seconds);
      setActualSeconds(0);
      setSavedMessage(pendingSession.status === 'completed' ? 'Session saved. A new plant has joined your planet!' : 'Session saved. Every attempt helps you learn your rhythm.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save this focus session.');
    } finally {
      setSaving(false);
    }
  }

  const mainLabel = status === 'idle' ? 'Arm Flip' : status === 'armed' ? 'Start' : status === 'focusing' || status === 'grace' ? 'Stop' : status === 'completed' ? 'Arm Again' : 'Try Again';
  const canvasTime = status === 'focusing' ? formatClock(remainingSeconds) : status === 'grace' ? `00:0${graceSeconds}` : status === 'armed' ? formatClock(duration.seconds) : undefined;

  return (
    <Screen title="Focus" eyebrow="YOUR QUIET MOMENT" subtitle="Flip your phone, grow a plant, and make time for what matters." refreshing={refreshing} onRefresh={() => void refreshData()}>
      <ErrorBanner message={error || dataError} />
      {savedMessage ? <View style={styles.successBanner}><Ionicons name="checkmark-circle" size={18} color={colors.primary} /><Text style={styles.successText}>{savedMessage}</Text></View> : null}
      <FocusCanvas state={status} timeLabel={canvasTime} />

      <Card style={styles.controlCard}>
        <Text style={styles.question}>What do you like to focus on now?</Text>
        <Text style={styles.fieldCaption}>SUBJECT</Text>
        {loading && !subjects.length ? <Text style={styles.mutedText}>Loading subjects…</Text> : null}
        {!loading && !subjects.length ? <EmptyState title="No subjects yet" message="Create your first subject in the Subjects tab, then come back to focus." /> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {subjects.map((subject) => {
            const selected = subject.id === selectedSubjectId;
            return (
              <Pressable
                key={subject.id}
                disabled={active}
                onPress={() => setSelectedSubjectId(subject.id)}
                style={[styles.subjectChip, selected && styles.subjectChipSelected]}
              >
                <View style={[styles.subjectDot, { backgroundColor: subject.color }]} />
                <Text style={[styles.subjectChipText, selected && styles.subjectChipTextSelected]}>{subject.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.fieldCaption}>DURATION</Text>
        <View style={styles.durationRow}>
          {durations.map((item) => (
            <Pressable key={item.id} disabled={active} onPress={() => selectDuration(item.id)} style={[styles.durationChip, durationId === item.id && styles.durationChipSelected]}>
              <Text style={[styles.durationText, durationId === item.id && styles.durationTextSelected]}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.mainActionWrap}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mainLabel}
            disabled={!selectedSubject || saving}
            onPress={handleMainAction}
            style={({ pressed }) => [styles.mainAction, status === 'grace' && styles.mainActionWarning, pressed && styles.mainActionPressed, (!selectedSubject || saving) && styles.disabled]}
          >
            <Ionicons name={status === 'focusing' || status === 'grace' ? 'stop' : status === 'armed' ? 'play' : 'leaf'} size={24} color="#FFFFFF" />
            <Text style={styles.mainActionText}>{mainLabel}</Text>
          </Pressable>
          <Text style={styles.actionHint}>{status === 'armed' ? 'Tap Start for a manual demo, or flip your phone face-down.' : status === 'focusing' ? 'Keep your phone face-down. Picking it up starts a 5-second grace period.' : status === 'grace' ? 'Put your phone face-down now to resume.' : 'Your selected subject and duration are ready.'}</Text>
        </View>

        <View style={styles.demoBox}>
          <View style={styles.demoHeader}>
            <Text style={styles.demoTitle}>Demo Controls</Text>
            <Text style={styles.demoBadge}>WEB FRIENDLY</Text>
          </View>
          <View style={styles.demoButtons}>
            <Button label="Simulate Flip Down" onPress={putDown} variant="secondary" disabled={status !== 'armed' && status !== 'grace'} style={styles.demoButton} textStyle={styles.demoButtonText} />
            <Button label="Simulate Pick Up" onPress={pickUp} variant="ghost" disabled={status !== 'focusing'} style={styles.demoButton} textStyle={styles.demoButtonText} />
            <Button label="Complete Now" onPress={() => finishSession('completed')} variant="ghost" disabled={status !== 'focusing' && status !== 'grace'} style={styles.demoButton} textStyle={styles.demoButtonText} />
          </View>
        </View>
      </Card>

      <Modal visible={reflectionVisible} transparent animationType="fade" onRequestClose={() => undefined}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.reflectionCard}>
            <View style={[styles.reflectionIcon, pendingSession?.status === 'interrupted' && styles.reflectionIconWarning]}>
              <Ionicons name={pendingSession?.status === 'completed' ? 'leaf' : 'git-branch'} size={28} color={pendingSession?.status === 'completed' ? colors.primary : colors.warning} />
            </View>
            <Text style={styles.reflectionTitle}>{pendingSession?.status === 'completed' ? 'Your plant is ready!' : 'A moment to reflect'}</Text>
            <Text style={styles.reflectionDescription}>{pendingSession?.status === 'completed' ? 'You protected this focused moment. Capture one thought before it joins your planet.' : 'This session was interrupted. A short reflection can help you shape the next one.'}</Text>
            <View style={styles.sessionSummary}>
              <Text style={styles.sessionSummaryText}>{selectedSubject?.name || 'Focus session'}</Text>
              <Text style={styles.sessionSummaryDetail}>{formatClock(pendingSession?.actualSeconds || 0)} focused · {pendingSession?.status}</Text>
            </View>
            <ErrorBanner message={error} />
            <FormInput label="One-sentence reflection (optional)" value={reflectionNote} onChangeText={setReflectionNote} placeholder="What worked well, or what will you try next?" multiline maxLength={500} autoFocus />
            <Button label="Save reflection & grow" onPress={() => void saveReflection()} loading={saving} />
            <Text style={styles.saveHint}>Your note is saved with this session. You can edit it later in Stats.</Text>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  successBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.bgMintAccent, borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: radius.md, padding: 12, marginBottom: spacing.md },
  successText: { flex: 1, color: colors.primaryDark, fontSize: 13, lineHeight: 19 },
  controlCard: { padding: spacing.lg, marginTop: -30, marginHorizontal: 8, borderRadius: 26 },
  question: { color: colors.textPrimary, fontSize: 19, lineHeight: 26, fontWeight: '700', textAlign: 'center', marginBottom: spacing.lg },
  fieldCaption: { color: colors.textMuted, fontSize: 10, fontWeight: '700', letterSpacing: 1.3, marginBottom: 9, marginTop: 4 },
  chipRow: { gap: 8, paddingBottom: spacing.lg, paddingRight: 8 },
  subjectChip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.bgSurfaceMuted, borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: radius.pill, paddingVertical: 10, paddingHorizontal: 13 },
  subjectChipSelected: { backgroundColor: colors.bgMintAccent, borderColor: colors.primary },
  subjectDot: { width: 8, height: 8, borderRadius: 4 },
  subjectChipText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  subjectChipTextSelected: { color: colors.primaryDark, fontWeight: '700' },
  durationRow: { flexDirection: 'row', gap: 7 },
  durationChip: { flex: 1, minHeight: 42, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bgSurfaceMuted, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle, paddingHorizontal: 5 },
  durationChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  durationText: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  durationTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  mainActionWrap: { alignItems: 'center', marginVertical: spacing.lg },
  mainAction: { width: 116, height: 116, borderRadius: 58, backgroundColor: colors.primary, borderWidth: 7, borderColor: colors.bgMintAccent, alignItems: 'center', justifyContent: 'center', gap: 4 },
  mainActionWarning: { backgroundColor: colors.warning, borderColor: '#FFF0D5' },
  mainActionPressed: { transform: [{ scale: 0.96 }], opacity: 0.85 },
  mainActionText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  actionHint: { maxWidth: 360, color: colors.textMuted, fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 12 },
  disabled: { opacity: 0.45 },
  demoBox: { backgroundColor: colors.bgSurfaceMuted, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.borderSubtle },
  demoHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  demoTitle: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  demoBadge: { color: colors.primary, fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  demoButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  demoButton: { flexGrow: 1, minHeight: 38, paddingHorizontal: 9, paddingVertical: 8 },
  demoButtonText: { fontSize: 10 },
  mutedText: { color: colors.textSecondary, fontSize: 13, marginBottom: spacing.md },
  modalOverlay: { flex: 1, justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(26,51,38,0.42)' },
  reflectionCard: { width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: colors.bgSurface, borderRadius: 28, borderWidth: 1, borderColor: colors.borderSubtle, padding: spacing.lg },
  reflectionIcon: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bgMintAccent, alignSelf: 'center', marginBottom: 12 },
  reflectionIconWarning: { backgroundColor: '#FFF0D5' },
  reflectionTitle: { color: colors.textPrimary, fontSize: 23, fontWeight: '800', textAlign: 'center', marginBottom: 7 },
  reflectionDescription: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, textAlign: 'center', marginBottom: spacing.md },
  sessionSummary: { backgroundColor: colors.bgSurfaceMuted, borderRadius: radius.md, padding: 12, marginBottom: spacing.md },
  sessionSummaryText: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  sessionSummaryDetail: { color: colors.textSecondary, fontSize: 12, textAlign: 'center', marginTop: 4, textTransform: 'capitalize' },
  saveHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16, textAlign: 'center', marginTop: 10 },
});
