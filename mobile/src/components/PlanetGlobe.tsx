import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop, Svg } from 'react-native-svg';

import { colors, plantColor, radius } from '../theme';
import { FocusSession } from '../types';
import { displaySpecies, formatDate } from '../utils/format';
import { Blossom, PlantArt } from './PlantGlyph';

// Coordinates mark the roots, in a 360 × 308 scene. Separate touch targets keep even a full garden selectable.
const plots = [[178, 157], [104, 142], [252, 138], [140, 211], [215, 205], [182, 88], [77, 200], [280, 194], [178, 261]];
export const plantsPerPage = plots.length;

const Globe = memo(function Globe() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 308">
      <Defs>
        <RadialGradient id="atmosphere" cx=".5" cy=".5" r=".5">
          <Stop stopColor="#D1ECB6" />
          <Stop offset="1" stopColor="#E9F6DE" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="meadow" x1="0%" y1="0%" x2="40%" y2="100%">
          <Stop stopColor="#F2F9B8" />
          <Stop offset=".54" stopColor="#B6DC80" />
          <Stop offset="1" stopColor="#76B868" />
        </LinearGradient>
      </Defs>
      <Circle cx="180" cy="145" r="177" fill="url(#atmosphere)" />
      <Ellipse cx="180" cy="292" rx="94" ry="10" fill={colors.primaryDark} opacity=".07" />
      <Ellipse cx="180" cy="290" rx="72" ry="5" fill={colors.primaryDark} opacity=".09" />
      <G transform="rotate(-19 180 154)">
        <Ellipse cx="180" cy="154" rx="176" ry="52" stroke={colors.grass} strokeWidth="1.4" fill="none" />
        <Circle cx="27" cy="128" r="5" fill={colors.primaryLight} />
      </G>
      <Circle cx="180" cy="155" r="126" fill="white" />
      <Circle cx="180" cy="155" r="122" fill="#2D784B" />
      <Path d="M59 140A122 122 0 0 1 300 135Q307 191 271 227Q222 272 143 259Q60 226 59 140" fill="url(#meadow)" />
      <Path d="M59 143Q98 67 171 93T299 128Q260 90 181 119T59 143" fill="#8BC572" />
      <Path d="M60 152Q101 97 168 139T299 144Q298 211 235 231Q147 267 84 208Q59 184 60 152" fill="#D3E982" />
      <Path d="M60 169Q109 119 174 161T299 151Q294 198 212 204T71 184Z" fill="#B2D975" />
      <Path d="M61 180Q131 235 184 192Q250 139 300 165Q293 203 250 231Q148 282 72 207Z" fill="#88C269" />
      <Path d="M63 190Q100 233 175 224Q255 210 297 174Q283 236 230 257Q124 288 63 190" fill="#58A35E" />
      <Path d="M86 222Q152 274 250 232Q182 281 108 247Z" fill="#86C26C" />
      <Path d="M82 106Q116 46 163 47M174 44L182 44" fill="none" stroke="white" strokeWidth="5" opacity=".7" strokeLinecap="round" />
      <Path d="M4 154A176 52 0 0 0 356 154" transform="rotate(-19 180 154)" fill="none" stroke="#FFFEEF" strokeWidth="2.5" />
      <Path d="M4 154A176 52 0 0 0 356 154" transform="rotate(-19 180 154)" fill="none" stroke={colors.primaryLight} strokeOpacity=".52" />
      <Circle cx="329" cy="132" r="6" fill="#FAFFCC" stroke={colors.grass} strokeWidth="2" />
      {[[92, 159], [129, 82], [155, 106], [237, 91], [259, 157], [119, 226], [233, 233], [192, 177], [216, 111]].map(([x, y], i) => (
        <G key={x} transform={`translate(${x} ${y})`}>
          <Path d="M0 0L-8-4L-4 1L0 3L5 2L10-4L2-1L2-6Z" fill="#518F48" />
          <Blossom x={-4} y={-5} size={i % 2 ? .58 : .8} />
          <Circle cx="8" cy="-7" r="2" fill="#FFFFD8" />
        </G>
      ))}
      {[[47, 74], [77, 34], [294, 45], [313, 226], [55, 257]].map(([x, y], i) => (
        <Path key={x} transform={`translate(${x} ${y}) scale(${i % 2 ? .68 : 1})`} d="M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11" fill={colors.grass} />
      ))}
    </Svg>
  );
});

interface GlobeProps {
  sessions: FocusSession[];
  selectedId?: number;
  onSelect: (id: number) => void;
}

export function PlanetGlobe({ sessions, selectedId, onSelect }: GlobeProps) {
  return (
    <View style={styles.scene}>
      <Globe />
      {sessions.map((session, index) => {
        const [x, y] = plots[index];
        const selected = session.id === selectedId;
        return (
          <Pressable
            key={session.id}
            accessibilityRole="button"
            accessibilityLabel={`${session.subjectName}, ${displaySpecies(session.plantSpecies)}, ${formatDate(session.startedAt)}`}
            accessibilityState={{ selected }}
            onPress={() => onSelect(session.id)}
            style={({ pressed }) => [
              styles.plot,
              { left: `${(x - 31) / 360 * 100}%`, top: `${(y - 56) / 308 * 100}%` },
              (selected || pressed) && styles.glow,
            ]}
          >
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              <Svg width="100%" height="100%" viewBox="0 0 100 100">
                <Ellipse cx="50" cy="92" rx="36" ry="6" fill="#27512F" opacity=".17" />
                <PlantArt species={session.plantSpecies} color={plantColor(session.subjectColor)} withered={session.status === 'interrupted'} />
              </Svg>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: '100%', maxWidth: 430, aspectRatio: 360 / 308, alignSelf: 'center' },
  plot: { position: 'absolute', width: '17.222%', aspectRatio: 1, borderRadius: radius.pill },
  glow: { backgroundColor: 'rgba(255,255,235,.8)', borderWidth: 2, borderColor: 'white', boxShadow: '0 0 14px 5px rgba(253,255,212,.88)' },
});
