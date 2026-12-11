import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Circle, Ellipse, G, Path, Polygon, Rect, Svg } from 'react-native-svg';

import { colors, radius, spacing } from '../theme';

export type FocusVisualState = 'idle' | 'armed' | 'focusing' | 'grace' | 'completed' | 'interrupted';

const stateCopy: Record<FocusVisualState, { label: string; caption: string }> = {
  idle: { label: 'Ready to grow', caption: 'Choose a subject and arm your session' },
  armed: { label: 'Flip down to start', caption: 'Place your phone face-down' },
  focusing: { label: 'Growing focus', caption: 'Your plant is thriving—stay present' },
  grace: { label: 'Put it back', caption: 'Return your phone within 5 seconds' },
  completed: { label: 'A new plant grew', caption: 'Your focused time made a difference' },
  interrupted: { label: 'A gentle pause', caption: 'Reflect, then try again when ready' },
};

export function FocusCanvas({ state, timeLabel }: { state: FocusVisualState; timeLabel?: string }) {
  const warning = state === 'grace' || state === 'interrupted';
  const grown = state === 'focusing' || state === 'completed';
  const copy = stateCopy[state];
  return (
    <View style={styles.wrapper}>
      <Svg width="100%" height="250" viewBox="0 0 360 250" preserveAspectRatio="xMidYMid slice">
        <Rect width="360" height="250" fill={warning ? '#FFF7E9' : '#EDF6EE'} />
        <Circle cx="290" cy="48" r="27" fill={warning ? '#F3C77B' : '#D6EBC5'} />
        <Circle cx="290" cy="48" r="19" fill={warning ? '#EDB657' : '#EFF6D8'} />
        <Path d="M0 141 C42 97 76 102 115 142 C157 89 203 91 247 142 C286 109 323 110 360 142 L360 250 L0 250Z" fill={warning ? '#EEE8CE' : '#D5E8D7'} />
        <Path d="M0 169 C48 132 89 142 132 169 C190 117 241 133 277 169 C312 142 338 145 360 158 L360 250 L0 250Z" fill={warning ? '#DCD6AF' : '#B9DABF'} />
        <G opacity={0.75}>
          <Polygon points="45,66 26,126 64,126" fill={colors.primaryLight} />
          <Polygon points="45,85 20,145 70,145" fill={colors.primary} />
          <Rect x="42" y="133" width="6" height="25" fill="#77926C" />
          <Polygon points="317,78 300,128 334,128" fill={colors.primaryLight} />
          <Polygon points="317,96 294,151 340,151" fill={colors.primary} />
          <Rect x="314" y="139" width="6" height="22" fill="#77926C" />
        </G>
        <Path d="M0 204 C64 169 111 188 162 193 C230 201 275 159 360 191 L360 250 L0 250Z" fill={warning ? '#C9C596' : '#8FC39B'} />
        <Path d="M0 225 C65 190 127 223 177 214 C245 201 298 188 360 215 L360 250 L0 250Z" fill={warning ? '#B2AE7B' : '#6DAF7F'} />
        <Ellipse cx="181" cy="216" rx={grown ? 48 : 34} ry="9" fill={colors.primaryDark} opacity={0.16} />
        <G transform={state === 'grace' ? 'rotate(9 180 207)' : undefined}>
          {state === 'idle' && <Ellipse cx="180" cy="204" rx="12" ry="7" fill="#9A7654" />}
          {state !== 'idle' && (
            <>
              <Path d="M180 210 C179 184 184 165 180 137" fill="none" stroke={warning ? colors.warning : colors.primaryDark} strokeWidth="5" strokeLinecap="round" />
              <Path d="M181 183 C157 185 145 172 148 155 C168 151 184 162 181 183Z" fill={warning ? '#C99A62' : colors.primaryLight} />
              <Path d="M181 163 C181 143 197 132 216 137 C215 157 201 169 181 163Z" fill={warning ? '#C99A62' : colors.primary} />
              {grown && <Path d="M180 145 C164 134 167 116 180 105 C196 117 198 134 180 145Z" fill={colors.primaryLight} />}
              {state === 'completed' && (
                <G>
                  <Circle cx="180" cy="104" r="7" fill="#FFFFFF" />
                  <Circle cx="171" cy="108" r="7" fill="#FFFFFF" />
                  <Circle cx="189" cy="108" r="7" fill="#FFFFFF" />
                  <Circle cx="180" cy="110" r="5" fill="#E9B94F" />
                </G>
              )}
            </>
          )}
        </G>
        <Path d="M93 217 C93 203 99 196 102 191 M102 217 C102 206 110 199 114 197 M271 216 C271 201 266 194 261 188 M277 216 C278 204 286 198 290 195" stroke={colors.bgMintAccent} strokeWidth="3" strokeLinecap="round" fill="none" />
      </Svg>
      <View style={[styles.stateBadge, warning && styles.warningBadge]}>
        <View style={[styles.stateDot, warning && styles.warningDot]} />
        <Text style={[styles.stateText, warning && styles.warningText]}>{copy.label}</Text>
      </View>
      {timeLabel ? (
        <View style={styles.timeBadge}>
          <Text style={[styles.timeText, warning && styles.warningText]}>{timeLabel}</Text>
        </View>
      ) : null}
      <View style={styles.captionWrap}>
        <Text style={styles.caption}>{copy.caption}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { height: 250, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.bgSurfaceMuted, marginBottom: spacing.md },
  stateBadge: { position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.90)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  warningBadge: { backgroundColor: '#FFF4DE' },
  stateDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary },
  warningDot: { backgroundColor: colors.warning },
  stateText: { color: colors.primaryDark, fontSize: 12, fontWeight: '700' },
  warningText: { color: colors.warning },
  timeBadge: { position: 'absolute', top: 56, left: 14, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: 'rgba(255,255,255,0.76)' },
  timeText: { color: colors.textPrimary, fontSize: 30, lineHeight: 38, fontWeight: '800', letterSpacing: 1 },
  captionWrap: { position: 'absolute', bottom: 13, left: 14, right: 14, backgroundColor: 'rgba(255,255,255,0.90)', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  caption: { color: colors.textSecondary, fontSize: 12, lineHeight: 17, textAlign: 'center' },
});
