import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, plantColor, radius, type } from '../theme';
import { FocusSession } from '../types';
import { displaySpecies, formatDate, formatSessionDuration } from '../utils/format';
import { PlantGlyph } from './PlantGlyph';
import { Card } from './ui';

interface MemoryProps extends React.PropsWithChildren {
  session: FocusSession;
  editing?: boolean;
  close?: React.ReactNode;
}

export function MemoryCard({ session, close, editing, children }: MemoryProps) {
  const interrupted = session.status === 'interrupted';
  return (
    <Card style={styles.paper}>
      <View style={styles.row}>
        <View style={[styles.stamp, interrupted && styles.amber]}>
          <PlantGlyph species={session.plantSpecies} color={plantColor(session.subjectColor)} size={42} withered={interrupted} />
        </View>
        <View style={styles.copy}>
          <Text style={styles.subject}>{session.subjectName}</Text>
          <Text style={styles.detail}>{displaySpecies(session.plantSpecies)} · {formatSessionDuration(session.actualSeconds)}</Text>
        </View>
        {close}
      </View>
      <View style={styles.meta}>
        <Text style={styles.date}>{formatDate(session.startedAt)}</Text>
        <View style={[styles.badge, interrupted && styles.amber]}>
          <Text style={[styles.status, interrupted && styles.warning]}>{interrupted ? 'Interrupted' : 'Completed'}</Text>
        </View>
      </View>
      {!editing && (
        <View style={styles.lines}>
          <Text style={[styles.note, !session.note && styles.empty]}>{session.note || 'No reflection yet.'}</Text>
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {Array.from({ length: Math.ceil((session.note.length + 1) / 18) + 1 }, (_, i) => <View key={i} style={styles.rule} />)}
          </View>
        </View>
      )}
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: '#FFFFFC', borderColor: colors.sage },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stamp: { backgroundColor: colors.bgSurfaceMuted, borderRadius: radius.md, padding: 5 },
  copy: { flex: 1 },
  subject: { ...type.heading, fontWeight: '700' },
  detail: { ...type.body, fontSize: 13 },
  meta: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',
    marginTop: 12, paddingBottom: 7, gap: 6, borderBottomWidth: 1, borderColor: colors.borderSubtle,
  },
  date: { ...type.journal, fontSize: 14, lineHeight: 24, color: colors.textSecondary },
  badge: { backgroundColor: colors.bgMintAccent, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  status: { ...type.label, fontSize: 11, color: colors.primaryDark },
  amber: { backgroundColor: colors.warningPaper },
  warning: { color: colors.warningInk },
  lines: { overflow: 'hidden' },
  note: { ...type.journal, fontSize: 16, lineHeight: 28, minHeight: 56 },
  empty: { color: colors.textSecondary, fontStyle: 'italic' },
  rule: { height: 28, borderBottomWidth: 1, borderColor: colors.borderSubtle },
});
