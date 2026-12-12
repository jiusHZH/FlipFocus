import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, plantColor, radius, type } from '../theme';
import { FocusSession, StatsSummary } from '../types';
import { formatMinutes } from '../utils/format';
import { PlantGlyph } from './PlantGlyph';
import { Card, ProgressBar } from './ui';

const day = 86_400_000;
const shortDate = (time: number) => new Date(time).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [
    hours ? `${hours} hour${hours === 1 ? '' : 's'}` : '',
    rest || !hours ? `${rest} minute${rest === 1 ? '' : 's'}` : '',
  ].filter(Boolean).join(', ');
}

// Anchor both ranges to the server's last UTC day, including when the device is in a different time zone.
function periodData(summary: StatsSummary, sessions: FocusSession[], month: boolean) {
  const daily = summary.dailyMinutes;
  const end = Date.parse(daily[daily.length - 1].date) + day;
  const start = end - (month ? 28 : 7) * day;
  const weeks = [0, 0, 0, 0];
  const totals = new Map<number, number>();
  for (const session of sessions) {
    const time = Date.parse(session.startedAt);
    if (session.status !== 'completed' || time < start || time >= end) continue;
    weeks[Math.floor((time - start) / (7 * day))] += session.actualSeconds;
    totals.set(session.subjectId, (totals.get(session.subjectId) ?? 0) + session.actualSeconds);
  }
  const bars = month ? weeks.map((seconds, i) => ({
    label: shortDate(start + i * 7 * day), minutes: Math.floor(seconds / 60),
  })) : daily;
  const subjects = summary.subjectBreakdown.map(subject => ({
    ...subject, minutes: Math.floor((totals.get(subject.subjectId) ?? 0) / 60),
  })).sort((a, b) => b.minutes - a.minutes);
  const partial = summary.totalSessions > sessions.length && Date.parse(sessions[sessions.length - 1]?.startedAt) >= start;
  return { start, end, bars, subjects, partial };
}

function Chart({ bars }: { bars: Array<{ label: string; minutes: number }> }) {
  const peak = Math.max(...bars.map(bar => bar.minutes), 1);
  const scale = Math.pow(10, Math.floor(Math.log10(peak)));
  const interval = Math.max(1, scale / 5);
  const step = Math.ceil(peak / (3 * interval)) * interval;
  const top = 3 * step;
  return (
    <View style={styles.plot}>
      {[3, 2, 1, 0].map(i => (
        <View key={i} style={[styles.guide, { top: (3 - i) * 40 }]}>
          <Text style={styles.tick}>{i * step}</Text>
          <View style={styles.line} />
        </View>
      ))}
      <View style={styles.columns}>
        {bars.map(bar => (
          <View key={bar.label} style={styles.column} accessible accessibilityLabel={`${bar.label}, ${duration(bar.minutes)}`}>
            <View style={styles.track}>
              <View style={[styles.bar, { height: Math.max(2, bar.minutes / top * 120) }, !bar.minutes && styles.zero]} />
            </View>
            <Text style={styles.label}>{bar.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function FocusCharts({ summary, sessions }: { summary: StatsSummary; sessions: FocusSession[] }) {
  const [month, setMonth] = useState(false);
  const { start, end, bars, subjects, partial } = periodData(summary, sessions, month);
  const total = bars.reduce((sum, bar) => sum + bar.minutes, 0);
  const subjectTotal = subjects.reduce((sum, subject) => sum + subject.minutes, 0);
  return (
    <>
      <View style={styles.switcher}>
        {['Week', 'Month'].map((period, i) => {
          const selected = month === (i === 1);
          return (
            <Pressable key={period} accessibilityRole="tab" accessibilityLabel={period} accessibilityState={{ selected }}
              onPress={() => setMonth(i === 1)} style={[styles.option, selected && styles.selected]}>
              <Text style={[styles.period, selected && styles.activeText]}>{period}</Text>
            </Pressable>
          );
        })}
      </View>
      <Card style={styles.chart}>
        <Text style={styles.range}>{shortDate(start)} – {shortDate(end - day)}</Text>
        <Text style={styles.units}>Minutes{month ? ' by week' : ''}</Text>
        <Chart bars={bars} />
        <Text style={styles.total}>{duration(total)}</Text>
      </Card>
      {partial && <Text style={styles.notice}>{month ? 'Monthly totals and subject times' : 'Subject times'} include the latest {sessions.length} sessions.</Text>}
      <Card>
        <Text style={type.heading}>Time by Subject</Text>
        {!subjects.length && <Text style={styles.notice}>Add a subject to track your time.</Text>}
        {subjects.map(item => (
          <View style={styles.subject} key={item.subjectId}>
            <PlantGlyph size={37} species={item.plantSpecies} color={plantColor(item.color)} />
            <View style={styles.detail}>
              <View style={styles.row}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.time}>{formatMinutes(item.minutes)}</Text>
              </View>
              <ProgressBar progress={item.minutes / (subjectTotal || 1)} color={plantColor(item.color)} height={6} />
            </View>
          </View>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  switcher: { flexDirection: 'row', backgroundColor: colors.bgMintAccent, borderRadius: radius.pill, padding: 4, marginBottom: 12 },
  option: { flex: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', minHeight: 34 },
  selected: { backgroundColor: colors.bgSurface },
  period: { ...type.label, color: colors.textSecondary, fontSize: 13 },
  activeText: { color: colors.primaryDark },
  chart: { borderColor: colors.sage, paddingHorizontal: 12 },
  range: { ...type.label, textAlign: 'center', color: colors.primaryDark },
  units: { color: colors.textSecondary, fontSize: 11, marginTop: 8 },
  plot: { marginTop: 13, paddingBottom: 12 },
  guide: { position: 'absolute', left: 0, right: 0, height: 16, marginTop: -8, flexDirection: 'row', alignItems: 'center' },
  tick: { fontSize: 10, width: 34, color: colors.textSecondary },
  line: { flex: 1, height: 1, backgroundColor: colors.borderSubtle },
  columns: { marginLeft: 34, flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center', gap: 9 },
  track: { height: 120, width: '100%', alignItems: 'center', justifyContent: 'flex-end' },
  bar: { backgroundColor: colors.primary, borderTopLeftRadius: 7, borderTopRightRadius: 7, width: '54%', maxWidth: 30 },
  zero: { backgroundColor: colors.sage },
  label: { color: colors.textSecondary, fontSize: 11 },
  total: { ...type.heading, fontSize: 16, textAlign: 'center', paddingTop: 10, borderTopWidth: 1, borderColor: colors.borderSubtle },
  subject: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: 14 },
  detail: { flex: 1, gap: 6 },
  row: { flexDirection: 'row', gap: 8, justifyContent: 'space-between' },
  name: { ...type.label, flex: 1 },
  time: { fontSize: 13, color: colors.textSecondary },
  notice: { ...type.body, fontSize: 13, marginBottom: 12 },
});
