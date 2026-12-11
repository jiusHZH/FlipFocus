import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Circle, Defs, Ellipse, G, Path, Svg } from 'react-native-svg';

import { PlantGlyph } from '../components/PlantGlyph';
import { Card, EmptyState, ErrorBanner, LoadingView, ProgressBar, Screen } from '../components/ui';
import { useFocusData } from '../context/DataContext';
import { colors, radius, spacing } from '../theme';
import { displaySpecies, formatDate, formatSessionDuration } from '../utils/format';

export function PlanetScreen() {
  const { sessions, summary, loading, refreshing, error, refreshData } = useFocusData();
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);
  const selectedSession = sessions.find((session) => session.id === selectedSessionId) || null;
  const plantSize = sessions.length > 30 ? 20 : sessions.length > 16 ? 26 : sessions.length > 8 ? 31 : 38;

  const plantPositions = useMemo(() => sessions.map((session, index) => {
    const angle = -Math.PI / 2 + index * 2.399963;
    const distance = sessions.length === 1 ? 20 : 20 + 74 * Math.sqrt((index + 0.5) / sessions.length);
    return {
      session,
      x: 170 + Math.cos(angle) * distance,
      y: 151 + Math.sin(angle) * distance * 0.79,
    };
  }), [sessions]);

  useEffect(() => {
    if (selectedSessionId && !sessions.some((session) => session.id === selectedSessionId)) setSelectedSessionId(null);
  }, [sessions, selectedSessionId]);

  if (loading && !summary) return <Screen title="Planet"><LoadingView /></Screen>;

  const totalMinutes = summary?.totalFocusedMinutes || 0;
  const nextLevelMinutes = summary?.planetStage.nextLevelMinutes || Math.max(1, totalMinutes);
  const stageProgress = totalMinutes / nextLevelMinutes;

  return (
    <Screen title="My Planet" eyebrow="YOUR LIVING MEMORY" subtitle="Every focused session leaves something beautiful behind." refreshing={refreshing} onRefresh={() => void refreshData()}>
      <ErrorBanner message={error} />
      <Card style={styles.stageCard}>
        <View style={styles.stageTopRow}>
          <View style={styles.stageIcon}><Ionicons name="planet" size={26} color={colors.primary} /></View>
          <View style={styles.stageCopy}>
            <Text style={styles.stageLabel}>PLANT KNOWLEDGE PLANET</Text>
            <Text style={styles.stageName}>Lv.{summary?.planetStage.level || 1} {summary?.planetStage.name || 'Seedling World'}</Text>
          </View>
          <View style={styles.plantCountBadge}><Text style={styles.plantCount}>{summary?.plantsGrown || 0}</Text><Text style={styles.plantCountLabel}>grown</Text></View>
        </View>
        <ProgressBar progress={stageProgress} height={9} />
        <View style={styles.progressLabels}><Text style={styles.progressText}>{Math.round(totalMinutes)} focused minutes</Text><Text style={styles.progressText}>Next stage at {nextLevelMinutes}m</Text></View>
      </Card>

      <Card style={styles.planetCard}>
        <Svg width="100%" height={330} viewBox="0 0 340 320">
          <Defs>
            <Ellipse id="orbitShape" cx="170" cy="162" rx="151" ry="62" />
          </Defs>
          <Ellipse cx="170" cy="171" rx="148" ry="59" fill="none" stroke={colors.borderSubtle} strokeWidth="2" transform="rotate(-12 170 171)" />
          <Ellipse cx="170" cy="275" rx="100" ry="15" fill={colors.primaryDark} opacity={0.09} />
          <Circle cx="170" cy="151" r="116" fill={colors.bgSurface} stroke={colors.borderSubtle} strokeWidth="5" />
          <Circle cx="170" cy="151" r="108" fill="#E5F1DA" />
          <Path d="M75 134 C98 98 127 111 141 86 C153 64 187 60 204 77 C217 91 205 108 225 120 C243 131 265 115 274 144 C282 171 254 179 254 203 C232 239 195 259 158 255 C133 253 123 229 100 220 C72 208 56 173 75 134Z" fill="#A9D3A6" />
          <Path d="M84 181 C117 163 137 186 157 174 C182 159 200 133 225 148 C242 158 252 183 271 181 C263 219 226 253 183 258 C135 264 100 231 84 181Z" fill="#78B98A" opacity={0.76} />
          <Path d="M85 102 C116 53 191 32 238 73" fill="none" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" opacity={0.65} />
          <Path d="M70 151 C115 130 221 128 270 151 M89 207 C131 184 214 185 250 207" fill="none" stroke={colors.bgMintAccent} strokeWidth="1.4" opacity={0.7} />
          {plantPositions.map(({ session, x, y }) => {
            const selected = selectedSessionId === session.id;
            return (
              <G
                key={session.id}
                onPress={() => setSelectedSessionId(selected ? null : session.id)}
                transform={`translate(${x - plantSize / 2} ${y - plantSize})`}
              >
                {selected && <Circle cx={plantSize / 2} cy={plantSize / 2} r={plantSize * 0.65} fill="#FFFFFF" stroke={colors.primaryDark} strokeWidth="2" />}
                <Circle cx={plantSize / 2} cy={plantSize / 2} r={Math.max(15, plantSize * 0.6)} fill="transparent" />
                <PlantGlyph species={session.plantSpecies} color={session.subjectColor} size={plantSize} withered={session.status === 'interrupted'} />
              </G>
            );
          })}
          {!sessions.length && (
            <G>
              <Ellipse cx="170" cy="195" rx="26" ry="6" fill={colors.primaryDark} opacity={0.12} />
              <Path d="M170 194 L170 153 M170 172 C153 174 145 163 147 151 C162 148 173 157 170 172Z M171 162 C172 147 184 139 197 143 C196 157 185 166 171 162Z" fill={colors.primaryLight} stroke={colors.primaryDark} strokeWidth="2" />
            </G>
          )}
        </Svg>
        <View style={styles.legend}>
          <View style={styles.legendItem}><View style={styles.legendDot} /><Text style={styles.legendText}>Completed = a new plant</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, styles.witheredDot]} /><Text style={styles.legendText}>Interrupted = a twig</Text></View>
        </View>
        <Text style={styles.planetHint}>{sessions.length ? 'Tap any plant to revisit its focus memory.' : 'Complete your first focus session to plant this world.'}</Text>
      </Card>

      {selectedSession ? (
        <Card style={styles.memoryCard}>
          <View style={styles.memoryHeader}>
            <View style={[styles.memoryPlant, { backgroundColor: colors.bgSurfaceMuted }]}><PlantGlyph species={selectedSession.plantSpecies} color={selectedSession.subjectColor} size={66} withered={selectedSession.status === 'interrupted'} /></View>
            <View style={styles.memoryCopy}>
              <Text style={styles.memoryEyebrow}>FOCUS MEMORY</Text>
              <Text style={styles.memoryTitle}>{selectedSession.subjectName}</Text>
              <Text style={styles.memorySpecies}>{displaySpecies(selectedSession.plantSpecies)} · {formatSessionDuration(selectedSession.actualSeconds)}</Text>
            </View>
            <Pressable accessibilityLabel="Close memory" onPress={() => setSelectedSessionId(null)} style={styles.closeButton}><Ionicons name="close" size={20} color={colors.textSecondary} /></Pressable>
          </View>
          <View style={styles.memoryMeta}>
            <View style={[styles.statusBadge, selectedSession.status === 'interrupted' && styles.interruptedBadge]}><Text style={[styles.statusText, selectedSession.status === 'interrupted' && styles.interruptedText]}>{selectedSession.status}</Text></View>
            <Text style={styles.memoryDate}>{formatDate(selectedSession.startedAt)}</Text>
          </View>
          <View style={styles.noteBox}>
            <Text style={styles.noteLabel}>REFLECTION NOTE</Text>
            <Text style={selectedSession.note ? styles.noteText : styles.noteEmpty}>{selectedSession.note || 'No reflection was written for this session.'}</Text>
          </View>
        </Card>
      ) : sessions.length ? (
        <Card><EmptyState title="A garden of small wins" message={`${sessions.length} focus memories live here. Select a plant above to see its subject, duration, and reflection.`} /></Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stageCard: { padding: spacing.lg },
  stageTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: spacing.md },
  stageIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.bgMintAccent, alignItems: 'center', justifyContent: 'center' },
  stageCopy: { flex: 1 },
  stageLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '700', letterSpacing: 1.1 },
  stageName: { color: colors.textPrimary, fontSize: 17, fontWeight: '800', marginTop: 4 },
  plantCountBadge: { alignItems: 'center', backgroundColor: colors.bgSurfaceMuted, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 7 },
  plantCount: { color: colors.primaryDark, fontSize: 20, fontWeight: '800' },
  plantCountLabel: { color: colors.textSecondary, fontSize: 10 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 9 },
  progressText: { color: colors.textSecondary, fontSize: 11 },
  planetCard: { padding: 4, paddingBottom: spacing.md, overflow: 'hidden' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, paddingHorizontal: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  witheredDot: { backgroundColor: colors.warning },
  legendText: { color: colors.textSecondary, fontSize: 10 },
  planetHint: { color: colors.textMuted, fontSize: 11, textAlign: 'center', marginTop: 9 },
  memoryCard: { borderColor: colors.primaryLight },
  memoryHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  memoryPlant: { width: 78, height: 78, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  memoryCopy: { flex: 1 },
  memoryEyebrow: { color: colors.primary, fontSize: 9, fontWeight: '700', letterSpacing: 1.2 },
  memoryTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '800', marginTop: 4 },
  memorySpecies: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  closeButton: { alignSelf: 'flex-start', padding: 5 },
  memoryMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md },
  statusBadge: { backgroundColor: colors.bgMintAccent, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  interruptedBadge: { backgroundColor: '#FFF0D5' },
  statusText: { color: colors.primaryDark, fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  interruptedText: { color: colors.warning },
  memoryDate: { color: colors.textSecondary, fontSize: 12 },
  noteBox: { borderTopWidth: 1, borderTopColor: colors.borderSubtle, marginTop: spacing.md, paddingTop: spacing.md },
  noteLabel: { color: colors.textMuted, fontSize: 9, fontWeight: '700', letterSpacing: 1.1, marginBottom: 6 },
  noteText: { color: colors.textPrimary, fontSize: 14, lineHeight: 21 },
  noteEmpty: { color: colors.textMuted, fontSize: 13, lineHeight: 20, fontStyle: 'italic' },
});
