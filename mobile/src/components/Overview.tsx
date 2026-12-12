import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Circle, Defs, G, LinearGradient, Path, Rect, Stop, Svg } from 'react-native-svg';

import { colors, radius, shadows, type } from '../theme';
import { StatsSummary } from '../types';
import { formatMinutes } from '../utils/format';
import { Hiker, Pine } from './Forest';
import { Blossom } from './PlantGlyph';

function Panorama({ minutes }: { minutes: number }) {
  return (
    <View style={styles.banner}>
      <View pointerEvents="none" style={styles.scenery}>
        <Svg width="100%" height="100%" viewBox="0 0 354 110" preserveAspectRatio="xMaxYMid slice">
          <Defs>
            <LinearGradient id="haze">
              <Stop stopColor="#F2F9DF" />
              <Stop offset=".32" stopColor="#F2F9DF" stopOpacity=".92" />
              <Stop offset=".66" stopColor="#F2F9DF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect width="354" height="110" fill="#CEF0D5" />
          <Circle cx="267" cy="25" r="20" fill="#FFFDE1" />
          <Path d="M116 70L166 37L183 46L227 12L274 56L298 27L354 40V110H0Z" fill="#96BF91" />
          <Path d="M174 61L227 12L203 55L217 47L210 63ZM274 56L298 27L294 58Z" fill="#CBE3AB" />
          <Path d="M201 32L227 12L251 34L227 23L223 28L217 24Z" fill="#FFFEEE" />
          <Path d="M85 85Q147 38 236 64T354 30V110H85Z" fill="#77AE68" />
          <Pine x={197} y={83} size={.35} color={colors.primaryLight} />
          <Pine x={305} y={74} size={.49} color="#428351" />
          <Pine x={327} y={84} size={.7} color={colors.primaryDark} />
          <Path d="M0 57Q129 64 185 80Q229 78 354 57V110H0Z" fill="#B9DC81" />
          <Path d="M0 90Q130 73 190 92T354 64V110H0Z" fill="#75AF61" />
          <Path d="M172 79Q262 71 242 91Q224 103 298 110H223Q195 101 225 88Q243 79 172 79" fill="#FFFCEA" />
          <G transform="translate(133 -77) scale(.48)"><Hiker /></G>
          <Pine x={357} y={103} size={.95} color="#225E3D" />
          <Blossom x={292} y={96} size={.75} />
          <Blossom x={308} y={89} size={.55} />
          <Blossom x={178} y={97} size={.62} />
          <Rect width="354" height="110" fill="url(#haze)" />
        </Svg>
      </View>
      <Text style={styles.today}>{minutes ? `${formatMinutes(minutes)} today` : 'A fresh start'}</Text>
      <Text style={styles.message}>{minutes ? 'Keep growing.' : 'Plant a seed today.'}</Text>
    </View>
  );
}

export function Overview({ summary }: { summary: StatsSummary }) {
  const narrow = useWindowDimensions().width < 365;
  const metrics = [
    ['leaf-outline', summary.totalSessions, 'Total Sessions'],
    ['time-outline', formatMinutes(summary.totalFocusedMinutes), 'Focused Time'],
    ['checkmark-circle-outline', summary.completionRate + '%', 'Completion Rate'],
    ['flower-outline', summary.plantsGrown, 'Plants Grown'],
    ['flame-outline', summary.currentStreakDays + 'd', 'Current Streak'],
    ['trophy-outline', summary.longestStreakDays + 'd', 'Longest Streak'],
  ] as const;
  return (
    <>
      <Panorama minutes={summary.dailyMinutes[summary.dailyMinutes.length - 1]?.minutes ?? 0} />
      <View style={[styles.grid, narrow && { gap: 7 }]}>
        {metrics.map(([icon, value, label]) => (
          <View key={label} style={[styles.metric, narrow && { minHeight: 110 }]}>
            <Ionicons name={icon} size={narrow ? 24 : 27} color={colors.primary} />
            <Text adjustsFontSizeToFit style={[styles.number, narrow && { fontSize: 19 }, String(value).length > 6 && styles.long]}>{value}</Text>
            <Text style={[styles.label, narrow && { fontSize: 10, letterSpacing: -.15 }]}>{label}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  banner: { height: 108, justifyContent: 'center', borderRadius: radius.lg, overflow: 'hidden', paddingHorizontal: 18, marginBottom: 14, backgroundColor: '#F2F9DF' },
  scenery: { position: 'absolute', right: 0, width: '100%', maxWidth: 375, height: '100%' },
  today: { ...type.heading, fontWeight: '700', color: colors.primaryDark },
  message: { ...type.journal, fontSize: 16, fontStyle: 'italic' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: {
    ...shadows.paper, flexBasis: '30%', flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingHorizontal: 3, paddingVertical: 12, minHeight: 125, borderWidth: 1, borderColor: colors.sage, borderRadius: 19, backgroundColor: colors.bgSurface,
  },
  number: { ...type.heading, fontSize: 23, lineHeight: 29, letterSpacing: -.6, fontWeight: '700', textAlign: 'center' },
  long: { fontSize: 16 },
  label: { color: colors.textSecondary, fontWeight: '500', fontSize: 11.5, lineHeight: 15, textAlign: 'center' },
});
