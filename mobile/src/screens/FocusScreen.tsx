import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FocusCanvas } from '../components/FocusCanvas';
import { PlantGlyph } from '../components/PlantGlyph';
import { ScenicDrawer } from '../components/ScenicDrawer';
import { SessionPostcard } from '../components/SessionPostcard';
import { Button, EmptyState, ErrorBanner, LoadingView } from '../components/ui';
import { useFocusData } from '../context/DataContext';
import { colors, radius, shadows, type } from '../theme';
import { displaySpecies, formatClock } from '../utils/format';
import { useFocusTimer } from './useFocusTimer';

const durations = [
  { label: '15 min', seconds: 900 },
  { label: '25 min', seconds: 1500 },
  { label: '45 min', seconds: 2700 },
  { label: '10s Demo', seconds: 10 },
];

type Menu = 'subject' | 'limit' | 'demo' | 'end';
type IconName = React.ComponentProps<typeof Ionicons>['name'];

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={onPress} style={styles.round}>
      <Ionicons name={icon} size={22} color={colors.primaryDark} />
    </Pressable>
  );
}

function Choice({ label, selected, onPress, children }: React.PropsWithChildren<{
  label: string; selected?: boolean; onPress: () => void;
}>) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.choice, (pressed || selected) && styles.selected]}
    >
      {children}
      <Text style={styles.choiceLabel}>{label}</Text>
      {selected && <Ionicons name="checkmark" color={colors.primary} size={20} />}
    </Pressable>
  );
}

export function FocusScreen() {
  const { subjects, sessions, loading, refreshing, refreshData, error } = useFocusData();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [subjectId, setSubjectId] = useState<number>();
  const [duration, setDuration] = useState(durations[1]);
  const [menu, setMenu] = useState<Menu | null>(null);
  const subject = subjects.find(item => item.id === subjectId) ?? subjects[0];
  const history = useMemo(() => sessions.slice(0, 3).map(session => session.status), [sessions]);
  const { clock, send, remaining, grace, progress } = useFocusTimer(duration.seconds);
  const { state } = clock;
  const armed = state === 'armed';
  const review = state === 'completed' || state === 'interrupted';
  const compact = height < 730;
  const close = () => setMenu(null);

  function act(event: Parameters<typeof send>[0]) {
    close();
    send(event);
  }

  function end() {
    if (armed) act('reset');
    else setMenu('end');
  }

  function renderMenu() {
    if (!menu || review) return null;
    const demo = menu === 'demo';
    return (
      <View style={[
        styles.scrim,
        { paddingTop: insets.top + 66, paddingBottom: insets.bottom + 16 },
        demo && styles.demoScrim,
        demo && state !== 'idle' && styles.sessionDemo,
      ]}>
        <Pressable accessibilityLabel="Dismiss" accessibilityRole="button" style={StyleSheet.absoluteFill} onPress={close} />
        <View style={[styles.options, demo && styles.demoOptions]}>
          <ScrollView>
            {menu === 'subject' && subjects.map(item => (
              <Choice key={item.id} label={item.name} selected={item.id === subject.id} onPress={() => { setSubjectId(item.id); close(); }}>
                <PlantGlyph species={item.plantSpecies} size={34} />
              </Choice>
            ))}
            {menu === 'limit' && durations.map(item => (
              <Choice key={item.label} label={item.label} selected={item === duration} onPress={() => { setDuration(item); close(); }}>
                <Ionicons name="time-outline" size={20} color={colors.primary} />
              </Choice>
            ))}
            {demo && (
              <>
                {state === 'focusing'
                  ? <Choice label="Simulate Pick Up" onPress={() => act('up')} />
                  : <Choice label="Simulate Flip Down" onPress={() => act('down')} />}
                {(state === 'focusing' || state === 'grace') && <Choice label="Complete Now" onPress={() => act('completeDemo')} />}
              </>
            )}
            {menu === 'end' && (
              <>
                <Text style={styles.dialogTitle}>End this session early?</Text>
                <Choice label="Keep focusing" onPress={close} />
                <Choice label="End as interrupted" onPress={() => act('finish')} />
              </>
            )}
          </ScrollView>
        </View>
      </View>
    );
  }

  return (
    <>
      <ScenicDrawer
        landscape={<FocusCanvas state="idle" history={history} />}
        refreshing={refreshing}
        onRefresh={refreshData}
        overlay={subject && (
          <Pressable accessibilityRole="button" accessibilityLabel="Demo" onPress={() => setMenu('demo')}
            style={[styles.demo, { top: insets.top + 12 }]}>
            <Ionicons name="phone-portrait-outline" color={colors.primaryDark} size={16} />
            <Text style={styles.demoText}>Demo</Text>
          </Pressable>
        )}
      >
        <View style={[styles.controls, compact && styles.compact]}>
          {error && <View><ErrorBanner message={error} /><Button label="Try again" onPress={refreshData} loading={refreshing} /></View>}
          {!subject && loading && <LoadingView label="Loading subjects…" />}
          {!subject && !loading && !error && <EmptyState title="Start with a subject" message="Add a subject in the Subjects tab to start focusing." />}
          {subject && (
            <>
              <Text style={[styles.question, width < 368 && styles.narrowQuestion]}>What do you like to focus on now?</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={`Choose subject, ${subject.name}`} onPress={() => setMenu('subject')} style={styles.subject}>
                <PlantGlyph species={subject.plantSpecies} size={32} />
                <Text style={styles.subjectLabel} numberOfLines={1}>{subject.name}</Text>
                <Ionicons name="chevron-down" color={colors.primary} size={18} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go"
                onPress={() => act('arm')}
                style={({ pressed }) => [styles.halo, compact && styles.smallHalo, pressed && styles.pressed]}
              >
                <View style={styles.ring}><View style={styles.go}><Text style={styles.goText}>Go</Text></View></View>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={`Set time limit · ${duration.label}`} onPress={() => setMenu('limit')} style={styles.limit}>
                <Ionicons name="time-outline" size={17} color={colors.primary} />
                <Text style={styles.limitText}>Set time limit · <Text style={styles.duration}>{duration.label}</Text></Text>
              </Pressable>
            </>
          )}
        </View>
      </ScenicDrawer>
      {state === 'idle' && renderMenu()}
      {state !== 'idle' && subject && (
        <Modal animationType="fade" presentationStyle="fullScreen" onRequestClose={() => {
          if (menu) close();
          else if (!review) end();
        }}>
          <View style={styles.immersive}>
            <FocusCanvas state={state} progress={progress} species={subject.plantSpecies} />
            {review ? (
              <SessionPostcard
                subject={subject.name}
                session={{
                  subjectId: subject.id, plannedMinutes: Math.ceil(duration.seconds / 60),
                  status: state, startedAt: new Date(clock.startedAt).toISOString(), endedAt: new Date(clock.endedAt).toISOString(),
                  actualSeconds: Math.max(1, Math.floor(clock.elapsed / 1000)),
                }}
                onSaved={() => act('reset')}
              />
            ) : (
              <View style={[styles.session, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 }]}>
                <View style={styles.timerRow}>
                  <RoundButton icon="phone-portrait-outline" label="Demo" onPress={() => setMenu('demo')} />
                  <Text maxFontSizeMultiplier={1.2} adjustsFontSizeToFit numberOfLines={1} style={styles.clock}>{formatClock(remaining)}</Text>
                  <RoundButton icon={armed ? 'close' : 'stop-outline'} label={armed ? 'Cancel' : 'End session'} onPress={end} />
                </View>
                {state === 'grace' && (
                  <View accessibilityRole="alert" style={styles.warning}>
                    <Ionicons name="alert-circle-outline" size={20} color={colors.warningInk} />
                    <Text style={styles.warningText}>Flip back within {grace}s</Text>
                  </View>
                )}
                <View style={styles.caption}>
                  <Text numberOfLines={1} style={styles.sessionSubject}>{subject.name}</Text>
                  <Text style={styles.status}>
                    {armed ? 'Place your phone face-down to start'
                      : state === 'grace' ? 'Phone lifted · Timer paused'
                      : `Face-down detected · Growing ${displaySpecies(subject.plantSpecies)}`}
                  </Text>
                  {(armed || state === 'grace') && (Platform.OS === 'web' || clock.simulated) && (
                    <Pressable accessibilityRole="button" accessibilityLabel="Simulate Flip Down" style={styles.flip} onPress={() => act('down')}>
                      <Ionicons name="phone-landscape-outline" size={18} color={colors.primaryDark} />
                      <Text style={styles.duration}>Simulate Flip Down</Text>
                    </Pressable>
                  )}
                </View>
                {renderMenu()}
              </View>
            )}
          </View>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  controls: { alignItems: 'center', paddingTop: 27, paddingBottom: 3 },
  compact: { paddingTop: 13 },
  question: { ...type.heading, textAlign: 'center', fontSize: 17, letterSpacing: -.3 },
  narrowQuestion: { fontSize: 14, lineHeight: 20 },
  subject: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 51, width: '90%',
    borderBottomWidth: 1, borderColor: colors.sage, paddingHorizontal: 10,
  },
  subjectLabel: { ...type.heading, flexShrink: 1, color: colors.primary, fontWeight: '700', fontSize: 20 },
  halo: {
    backgroundColor: colors.bgSurfaceMuted, width: 136, height: 136, borderRadius: radius.pill,
    padding: 7, marginTop: 24, marginBottom: 12, borderWidth: 1, borderColor: colors.bgMintAccent,
  },
  smallHalo: { width: 104, height: 104, marginTop: 12, marginBottom: 4 },
  ring: { flex: 1, borderRadius: radius.pill, backgroundColor: colors.sage, padding: 5 },
  go: {
    ...shadows.floating, flex: 1, borderRadius: radius.pill, backgroundColor: colors.primary,
    borderWidth: 2, borderColor: colors.bgSurface, justifyContent: 'center', alignItems: 'center',
  },
  goText: { fontSize: 28, fontWeight: '700', color: colors.bgSurface },
  pressed: { transform: [{ scale: .96 }] },
  limit: { flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: 44, paddingHorizontal: 8 },
  limitText: { ...type.body, fontSize: 14 },
  duration: { ...type.label, color: colors.primaryDark },
  demo: {
    ...shadows.paper, position: 'absolute', right: 18, flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 13, minHeight: 40, backgroundColor: 'rgba(255,255,255,.8)', borderRadius: radius.pill,
  },
  demoText: { ...type.label, color: colors.primaryDark, fontSize: 12 },
  scrim: {
    ...StyleSheet.absoluteFill, backgroundColor: 'rgba(24,56,33,.22)', paddingHorizontal: 18,
    alignItems: 'center', justifyContent: 'center',
  },
  demoScrim: { backgroundColor: 'rgba(24,56,33,.08)', alignItems: 'flex-end', justifyContent: 'flex-start' },
  sessionDemo: { alignItems: 'flex-start' },
  options: { ...shadows.floating, maxHeight: '100%', maxWidth: 400, width: '100%', borderRadius: radius.lg, padding: 10, backgroundColor: colors.bgSurface },
  demoOptions: { width: 206 },
  choice: { flexDirection: 'row', alignItems: 'center', minHeight: 48, padding: 10, gap: 10, borderRadius: radius.md },
  choiceLabel: { ...type.body, color: colors.textPrimary, flex: 1 },
  selected: { backgroundColor: colors.bgSurfaceMuted },
  dialogTitle: { ...type.heading, margin: 12 },
  immersive: { flex: 1, backgroundColor: colors.bgCanvas },
  session: { flex: 1, alignItems: 'center', paddingHorizontal: 18 },
  timerRow: { flexDirection: 'row', alignItems: 'center', width: '100%', maxWidth: 530, justifyContent: 'space-between' },
  round: { ...shadows.paper, backgroundColor: 'rgba(255,255,255,.82)', borderRadius: 22, width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  clock: { flexShrink: 1, color: colors.textPrimary, fontSize: 52, fontVariant: ['tabular-nums'], fontWeight: '500', letterSpacing: -1.5 },
  warning: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: colors.warningPaper, marginTop: 12 },
  warningText: { ...type.label, color: colors.warningInk },
  caption: { alignItems: 'center', marginTop: 'auto', marginBottom: 22, gap: 6, maxWidth: '100%' },
  sessionSubject: { ...type.heading, fontSize: 21, fontWeight: '700' },
  status: { ...type.body, fontSize: 14, textAlign: 'center', color: colors.primaryDark },
  flip: { ...shadows.paper, backgroundColor: 'rgba(255,255,255,.83)', flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 19, minHeight: 44, borderRadius: radius.pill, marginTop: 8 },
});
