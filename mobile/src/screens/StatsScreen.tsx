import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { apiRequest } from '../api/client';
import { BarcodeStrip, CampBanner, PassportAvatar } from '../components/BotanicalBanner';
import { MemoryCard } from '../components/MemoryCard';
import { PlantGlyph } from '../components/PlantGlyph';
import { Button, Card, EmptyState, ErrorBanner, FormInput, IconButton, LoadingView, ProgressBar, Screen, SectionHeader, confirmAction } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useFocusData } from '../context/DataContext';
import { colors, radius, shadows, spacing, type } from '../theme';
import { FocusSession } from '../types';
import { formatMinutes, formatSessionDuration } from '../utils/format';

type SectionTab = 'overview' | 'stats' | 'records';
type ChartRange = 'week' | 'month';

function formatLongMinutes(totalMinutes: number) {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (!h) return `${m} ${m === 1 ? 'minute' : 'minutes'}`;
  if (!m) return `${h} ${h === 1 ? 'hour' : 'hours'}`;
  return `${h} ${h === 1 ? 'hour' : 'hours'}, ${m} ${m === 1 ? 'minute' : 'minutes'}`;
}

export function StatsScreen() {
  const { user, signOut, apiUrl, updateApiUrl } = useAuth();
  const { sessions, summary, loading, refreshing, error: dataError, refreshData } = useFocusData();
  const [section, setSection] = useState<SectionTab>('overview');
  const [range, setRange] = useState<ChartRange>('week');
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
      setApiMessage('API address saved and synced.');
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
    const confirmed = await confirmAction(
      'Delete this focus log?',
      `${session.subjectName} · ${formatSessionDuration(session.actualSeconds)} will be removed from your planet and stats.`,
    );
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

  const monthlyBuckets = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const buckets = [
      { key: 'w1', label: '3w ago', minutes: 0 },
      { key: 'w2', label: '2w ago', minutes: 0 },
      { key: 'w3', label: 'Last wk', minutes: 0 },
      { key: 'w4', label: 'This wk', minutes: 0 },
    ];
    for (const s of sessions) {
      if (s.status !== 'completed') continue;
      const diffDays = Math.floor((now - new Date(s.startedAt).getTime()) / dayMs);
      if (diffDays < 0 || diffDays >= 28) continue;
      const idx = 3 - Math.floor(diffDays / 7);
      if (buckets[idx]) buckets[idx].minutes += Math.round(s.actualSeconds / 60);
    }
    return buckets;
  }, [sessions]);

  const dailyMinutes = summary?.dailyMinutes || [];
  const activeBars = range === 'week'
    ? dailyMinutes.map((d) => ({ key: d.date, label: d.label, minutes: d.minutes }))
    : monthlyBuckets;
  const maxBar = Math.max(10, ...activeBars.map((b) => b.minutes));
  const chartTotalMinutes = activeBars.reduce((sum, b) => sum + b.minutes, 0);
  const dateRangeLabel = range === 'week' && dailyMinutes.length >= 2
    ? `${dailyMinutes[0].date.replaceAll('-', '.')} – ${dailyMinutes[dailyMinutes.length - 1].date.replaceAll('-', '.')}`
    : 'Last 28 Days (Weekly Totals)';

  const breakdown = summary?.subjectBreakdown || [];
  const maxSubjectMinutes = Math.max(1, ...breakdown.map((item) => item.minutes));
  const stage = summary?.planetStage;

  const metrics = [
    { label: 'Sessions', value: String(summary?.totalSessions ?? 0), icon: 'leaf' as const },
    { label: 'Focused', value: formatMinutes(summary?.totalFocusedMinutes ?? 0), icon: 'time' as const },
    { label: 'Completion', value: `${summary?.completionRate ?? 0}%`, icon: 'checkmark-circle' as const },
    { label: 'Plants', value: String(summary?.plantsGrown ?? 0), icon: 'flower' as const },
    { label: 'Streak', value: `${summary?.currentStreakDays ?? 0}d`, icon: 'flame' as const },
    { label: 'Best Streak', value: `${summary?.longestStreakDays ?? 0}d`, icon: 'trophy' as const },
  ];

  return (
    <Screen title="Garden Profile" refreshing={refreshing} onRefresh={() => void refreshData()}>
      <ErrorBanner message={requestError || dataError} />
      {apiMessage ? (
        <View style={styles.apiSuccess}>
          <Text style={styles.apiSuccessText}>{apiMessage}</Text>
        </View>
      ) : null}

      {/* Focus Passport Identity Card (inspired by Focus Traveller's Identified Card, botanical green) */}
      <Card style={styles.passportCard}>
        <View style={styles.passportTop}>
          <PassportAvatar />
          <View style={styles.passportInfo}>
            <View style={styles.passportTitleRow}>
              <Text style={styles.passportName} numberOfLines={1}>{user?.name || 'FlipFocus Gardener'}</Text>
              <View style={styles.medalBadge}>
                <Ionicons name="leaf" size={14} color="#FFFFFF" />
              </View>
            </View>
            <Text style={styles.passportEmail} numberOfLines={1}>{user?.email}</Text>
            <Text style={styles.passportTags}>#FlipFocus  #Lv{stage?.level ?? 1}_{stage?.name.replace(/\s+/g, '') ?? 'Seedling'}</Text>
            <Text style={styles.passportStamp}>IDENTIFIED CARD FOR FLIPFOCUS GARDEN</Text>
            <BarcodeStrip />
          </View>
        </View>

        <View style={styles.passportFooter}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setApiExpanded((v) => !v)}
            style={styles.apiToggle}
          >
            <Ionicons name="settings-outline" size={15} color={colors.textSecondary} />
            <Text style={styles.apiToggleText} numberOfLines={1}>API: {apiUrl.replace(/^https?:\/\//, '')}</Text>
            <Ionicons name={apiExpanded ? 'chevron-up' : 'chevron-down'} size={15} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => void signOut()}
            style={({ pressed }) => [styles.logoutPill, pressed && styles.pressed]}
          >
            <Ionicons name="log-out-outline" size={15} color={colors.primaryDark} />
            <Text style={styles.logoutText}>Log out</Text>
          </Pressable>
        </View>

        {apiExpanded ? (
          <View style={styles.apiEditor}>
            <FormInput
              label="Custom API Base URL"
              value={apiDraft}
              onChangeText={setApiDraft}
              autoCapitalize="none"
              keyboardType="url"
              placeholder="http://192.168.1.10:4000/api"
            />
            <Text style={styles.apiHint}>Use your computer’s reachable LAN or tunnel URL when testing on a physical iPhone.</Text>
            <Button label="Save & Refresh" onPress={() => void saveApiUrl()} variant="secondary" />
          </View>
        ) : null}
      </Card>

      {/* Bold Forest-Green Capsule Segmented Bar (Overview | Stats | Records) */}
      <View accessibilityRole="tablist" style={styles.segmentBar}>
        {([
          { id: 'overview', label: 'Overview', icon: 'grid-outline', activeIcon: 'grid' },
          { id: 'stats', label: 'Stats', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
          { id: 'records', label: 'Records', icon: 'book-outline', activeIcon: 'book' },
        ] as const).map((tab) => {
          const active = section === tab.id;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setSection(tab.id)}
              style={({ pressed }) => [styles.segmentItem, active && styles.segmentItemActive, pressed && styles.pressed]}
            >
              <Ionicons name={active ? tab.activeIcon : tab.icon} size={17} color={active ? colors.primaryDark : colors.bgMintAccent} />
              <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {loading && !summary ? (
        <LoadingView label="Gathering your garden journal…" />
      ) : section === 'overview' ? (
        <>
          {/* Botanical Camp Banner */}
          <View style={styles.bannerCard}>
            <CampBanner />
            <View style={styles.bannerPill}>
              <Ionicons name="sparkles" size={13} color={colors.primaryDark} />
              <Text style={styles.bannerPillText}>
                Lv.{stage?.level ?? 1} {stage?.name ?? 'Seedling World'}
              </Text>
            </View>
          </View>

          {/* 3x2 Crisp White & Green-Bordered Metric Tiles */}
          <View style={styles.metricGrid}>
            {metrics.map((metric) => (
              <View key={metric.label} style={styles.metricTile}>
                <View style={styles.metricIcon}>
                  <Ionicons name={metric.icon} size={20} color={colors.primary} />
                </View>
                <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>{metric.value}</Text>
                <Text style={styles.metricLabel}>{metric.label}</Text>
              </View>
            ))}
          </View>
        </>
      ) : section === 'stats' ? (
        <>
          {/* Range Switcher (Week | Month) */}
          <View style={styles.rangeSwitch}>
            {(['week', 'month'] as const).map((item) => {
              const active = range === item;
              return (
                <Pressable
                  key={item}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setRange(item)}
                  style={[styles.rangeOption, active && styles.rangeOptionActive]}
                >
                  <Text style={[styles.rangeText, active && styles.rangeTextActive]}>
                    {item === 'week' ? 'Week' : 'Month'}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.dateRange}>{dateRangeLabel}</Text>

          {/* Clean Bordered Chart Card */}
          <Card style={styles.chartCard}>
            {activeBars.length ? (
              <>
                <View style={styles.chartArea}>
                  {[1, 0.5, 0].map((ratio, idx) => (
                    <View key={idx} style={[styles.gridRow, { top: 14 + idx * 54 }]}>
                      <Text style={styles.axisLabel}>{Math.round(maxBar * ratio)}</Text>
                      <View style={styles.gridLine} />
                    </View>
                  ))}
                  <View style={styles.barsRow}>
                    {activeBars.map((bar) => {
                      const barHeight = bar.minutes > 0 ? Math.max(10, (bar.minutes / maxBar) * 108) : 4;
                      return (
                        <View key={bar.key} style={styles.barColumn}>
                          <Text style={styles.barTopValue}>{bar.minutes > 0 ? bar.minutes : ''}</Text>
                          <View style={styles.barTrack}>
                            <View
                              style={[
                                styles.barFill,
                                {
                                  height: barHeight,
                                  backgroundColor: bar.minutes > 0 ? colors.primary : colors.borderSubtle,
                                },
                              ]}
                            />
                          </View>
                          <Text style={styles.barLabel}>{bar.label}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
                <Text style={styles.chartTotal}>{formatLongMinutes(chartTotalMinutes)}</Text>
              </>
            ) : (
              <EmptyState title="No chart data yet" message="Complete a focus session to start tracking your daily rhythm." />
            )}
          </Card>

          <Card style={styles.breakdownCard}>
            <SectionHeader title="Time by Subject" caption="Completed minutes per study area" />
            {breakdown.length ? breakdown.map((item) => (
              <View key={item.subjectId} style={styles.breakdownRow}>
                <View style={styles.breakdownHeader}>
                  <View style={styles.breakdownLeft}>
                    <View style={styles.miniPlant}>
                      <PlantGlyph species={item.plantSpecies} color={item.color} size={24} />
                    </View>
                    <Text style={styles.breakdownName} numberOfLines={1}>{item.name}</Text>
                  </View>
                  <Text style={styles.breakdownValue}>{formatMinutes(item.minutes)}</Text>
                </View>
                <ProgressBar progress={item.minutes / maxSubjectMinutes} color={item.color} height={7} />
                <Text style={styles.breakdownCaption}>{item.sessions} {item.sessions === 1 ? 'session' : 'sessions'}</Text>
              </View>
            )) : (
              <EmptyState title="No subject breakdown yet" message="Completed sessions will be grouped by subject here." />
            )}
          </Card>
        </>
      ) : (
        <>
          <SectionHeader
            title="Focus Journal"
            caption={`${sessions.length} recorded ${sessions.length === 1 ? 'session' : 'sessions'}`}
          />
          {!sessions.length ? (
            <Card>
              <EmptyState title="No focus logs yet" message="Your completed plants and reflections will be collected here." />
            </Card>
          ) : (
            sessions.map((session) => {
              const isEditing = editingNoteId === session.id;
              return (
                <MemoryCard
                  key={session.id}
                  session={session}
                  editing={isEditing}
                  close={
                    <View style={styles.recordButtons}>
                      <IconButton icon="create-outline" label={`Edit note for ${session.subjectName}`} onPress={() => beginNoteEdit(session)} />
                      <IconButton
                        icon="trash-outline"
                        label={`Delete log for ${session.subjectName}`}
                        destructive
                        disabled={deletingId === session.id}
                        onPress={() => void deleteSession(session)}
                      />
                    </View>
                  }
                >
                  {isEditing ? (
                    <View style={styles.noteEditor}>
                      <FormInput
                        label="Reflection note"
                        value={noteDraft}
                        onChangeText={setNoteDraft}
                        multiline
                        maxLength={500}
                        placeholder="Write a one-sentence study reflection…"
                      />
                      <ErrorBanner message={editError} />
                      <View style={styles.noteActions}>
                        <Button label="Cancel" onPress={() => setEditingNoteId(null)} variant="ghost" style={styles.noteActionBtn} />
                        <Button label="Save Note" onPress={() => void saveNote(session.id)} loading={savingNote} style={styles.noteActionBtn} />
                      </View>
                    </View>
                  ) : null}
                </MemoryCard>
              );
            })
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },
  apiSuccess: { backgroundColor: colors.bgMintAccent, borderRadius: radius.md, padding: 10, marginBottom: spacing.sm },
  apiSuccessText: { color: colors.primaryDark, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  passportCard: {
    backgroundColor: '#FFFFFC',
    borderColor: colors.sage,
    padding: 14,
    marginBottom: spacing.md,
  },
  passportTop: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  passportInfo: { flex: 1, minWidth: 0 },
  passportTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  passportName: { color: colors.textPrimary, fontSize: 19, fontWeight: '800', flex: 1 },
  medalBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  passportEmail: { color: colors.textSecondary, fontSize: 12, marginTop: 2 },
  passportTags: { color: colors.primary, fontSize: 11, fontWeight: '600', marginTop: 6 },
  passportStamp: { color: colors.textMuted, fontSize: 8, fontWeight: '700', letterSpacing: 0.7, marginTop: 8 },
  passportFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: colors.bgSurfaceMuted,
  },
  apiToggle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, minWidth: 0 },
  apiToggleText: { flex: 1, color: colors.textSecondary, fontSize: 11, fontWeight: '500' },
  logoutPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.bgMintAccent,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  logoutText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700' },
  apiEditor: { marginTop: spacing.md, paddingTop: spacing.sm, borderTopWidth: 1, borderColor: colors.borderSubtle },
  apiHint: { color: colors.textMuted, fontSize: 11, lineHeight: 16, marginTop: -8, marginBottom: 12 },
  segmentBar: {
    ...shadows.paper,
    flexDirection: 'row',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 5,
    marginBottom: spacing.md,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 18,
  },
  segmentItemActive: { backgroundColor: colors.bgSurface },
  segmentLabel: { color: colors.bgMintAccent, fontSize: 13, fontWeight: '600' },
  segmentLabelActive: { color: colors.primaryDark, fontWeight: '700' },
  bannerCard: {
    ...shadows.paper,
    height: 124,
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: spacing.md,
    position: 'relative',
  },
  bannerPill: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 252, 0.92)',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  bannerPillText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
    marginBottom: spacing.md,
  },
  metricTile: {
    ...shadows.paper,
    width: '31.5%',
    minHeight: 118,
    backgroundColor: '#FFFFFC',
    borderColor: colors.sage,
    borderWidth: 1.2,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.bgMintAccent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  metricValue: { color: colors.textPrimary, fontSize: 19, fontWeight: '800', textAlign: 'center' },
  metricLabel: { color: colors.primary, fontSize: 11, fontWeight: '600', textAlign: 'center', marginTop: 4 },
  rangeSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.bgSurfaceMuted,
    borderRadius: radius.md,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    marginBottom: 10,
  },
  rangeOption: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12 },
  rangeOptionActive: { backgroundColor: colors.bgSurface, ...shadows.paper },
  rangeText: { color: colors.textSecondary, fontSize: 13, fontWeight: '600' },
  rangeTextActive: { color: colors.primaryDark, fontWeight: '700' },
  dateRange: { color: colors.primaryDark, fontSize: 13, fontWeight: '700', textAlign: 'center', marginBottom: 10 },
  chartCard: { backgroundColor: '#FFFFFC', borderColor: colors.sage, borderWidth: 1.2, padding: spacing.md },
  chartArea: { height: 168, position: 'relative', justifyContent: 'flex-end' },
  gridRow: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  axisLabel: { width: 26, color: colors.textMuted, fontSize: 10, textAlign: 'right' },
  gridLine: { flex: 1, height: 1, backgroundColor: colors.borderSubtle, opacity: 0.7 },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 34, gap: 6, height: 158 },
  barColumn: { flex: 1, height: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  barTopValue: { height: 16, color: colors.textSecondary, fontSize: 10, fontWeight: '600' },
  barTrack: { height: 112, width: '64%', maxWidth: 26, justifyContent: 'flex-end' },
  barFill: { width: '100%', borderTopLeftRadius: 6, borderTopRightRadius: 6, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 },
  barLabel: { color: colors.textSecondary, fontSize: 10, fontWeight: '600', marginTop: 6 },
  chartTotal: { color: colors.primaryDark, fontSize: 14, fontWeight: '700', textAlign: 'center', marginTop: 14 },
  breakdownCard: { backgroundColor: '#FFFFFC' },
  breakdownRow: { marginBottom: spacing.md },
  breakdownHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 6 },
  breakdownLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 },
  miniPlant: { width: 30, height: 30, borderRadius: 10, backgroundColor: colors.bgSurfaceMuted, alignItems: 'center', justifyContent: 'center' },
  breakdownName: { color: colors.textPrimary, fontSize: 14, fontWeight: '600', flex: 1 },
  breakdownValue: { color: colors.primaryDark, fontSize: 13, fontWeight: '700' },
  breakdownCaption: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  recordButtons: { flexDirection: 'row', gap: 6 },
  noteEditor: { marginTop: 12 },
  noteActions: { flexDirection: 'row', gap: 10 },
  noteActionBtn: { flex: 1 },
});
