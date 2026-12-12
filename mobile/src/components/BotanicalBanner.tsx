import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Svg } from 'react-native-svg';

import { colors } from '../theme';
import { Blossom, PlantArt } from './PlantGlyph';

export const PassportAvatar = memo(function PassportAvatar() {
  return (
    <View style={styles.avatarBox}>
      <Svg width="100%" height="100%" viewBox="0 0 112 124">
        <Defs>
          <LinearGradient id="passportSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop stopColor="#D7EED8" />
            <Stop offset="0.65" stopColor="#EFF8E6" />
            <Stop offset="1" stopColor="#FAFDF5" />
          </LinearGradient>
        </Defs>
        <Rect width="112" height="124" rx="18" fill="url(#passportSky)" />
        <Circle cx="86" cy="26" r="14" fill="#FFFBE0" opacity="0.92" />
        <Path d="M0 78 L24 54 L50 72 L78 46 L112 72 V124 H0 Z" fill="#AED5B0" />
        <Path d="M0 90 Q32 76 62 88 T112 84 V124 H0 Z" fill="#7EC08E" />
        <Path d="M0 104 Q44 92 112 102 V124 H0 Z" fill="#529B67" />
        {/* Stylized botanical traveler badge */}
        <G transform="translate(56 80)">
          <Ellipse cx="0" cy="27" rx="22" ry="5" fill="#1D4B30" opacity="0.2" />
          <Path d="M-15 8 Q0 0 15 8 L19 25 Q0 30 -19 25 Z" fill="#2A6D47" />
          <Rect x="-11" y="9" width="22" height="15" rx="5" fill="#DF9842" />
          <Circle cx="0" cy="-6" r="13" fill="#F8D8B0" />
          <Path d="M-15 -10 Q0 -25 15 -10 Q9 -6 -9 -6 Z" fill="#2E7D52" />
          <Circle cx="0" cy="-21" r="4" fill="#E8B84B" />
          <Circle cx="-4.5" cy="-5" r="1.5" fill="#1B3527" />
          <Circle cx="4.5" cy="-5" r="1.5" fill="#1B3527" />
          <Path d="M-3 0 Q0 3 3 0" stroke="#7A4E2D" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </G>
        <Blossom x={20} y={108} size={0.7} />
        <Blossom x={92} y={106} size={0.65} />
      </Svg>
    </View>
  );
});

export const CampBanner = memo(function CampBanner() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 124" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="campSky" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop stopColor="#D8EEDB" />
          <Stop offset="0.58" stopColor="#ECF7E4" />
          <Stop offset="1" stopColor="#FAFBE9" />
        </LinearGradient>
      </Defs>
      <Rect width="360" height="124" fill="url(#campSky)" />
      <Circle cx="298" cy="30" r="22" fill="#FFFCE2" />
      <Path d="M0 78 L46 42 L94 72 L152 36 L212 74 L274 44 L360 76 V124 H0 Z" fill="#B6DAB8" />
      <Path d="M0 92 Q74 66 164 88 T360 78 V124 H0 Z" fill="#89C48F" />
      <Path d="M0 102 Q118 82 224 98 T360 94 V124 H0 Z" fill="#F2F8EB" />
      {/* Pine silhouettes */}
      {[[30, 86, 0.45], [56, 82, 0.55], [314, 84, 0.52], [338, 90, 0.42]].map(([x, y, s]) => (
        <G key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <Path d="M0 -88 L-24 -24 H-10 L-30 16 H30 L10 -24 H24 Z" fill="#2E7D52" />
          <Rect x="-3" y="14" width="6" height="12" fill="#5D442B" />
        </G>
      ))}
      {/* Botanical greenhouse / study tent */}
      <G transform="translate(216 66)">
        <Ellipse cx="26" cy="34" rx="34" ry="6" fill="#2A5E3E" opacity="0.16" />
        <Path d="M-2 32 L22 -4 L54 32 Z" fill="#E9AE48" />
        <Path d="M22 -4 L38 32 L54 32 Z" fill="#D59032" />
        <Path d="M12 32 L22 10 L32 32 Z" fill="#225A3C" />
        <Path d="M22 -4 V-10" stroke="#7A512D" strokeWidth="2" strokeLinecap="round" />
      </G>
      {/* Growing plant on the left */}
      <G transform="translate(104 42) scale(0.62)">
        <PlantArt species="monstera" />
      </G>
      <Blossom x={76} y={108} size={0.85} />
      <Blossom x={164} y={106} size={0.7} />
      <Blossom x={294} y={108} size={0.8} />
    </Svg>
  );
});

export const BarcodeStrip = memo(function BarcodeStrip() {
  const widths = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 1, 3, 1, 2];
  return (
    <View style={styles.barcodeRow} accessible={false}>
      {widths.map((w, idx) => (
        <View key={idx} style={[styles.barcodeBar, { width: w, opacity: idx % 3 === 0 ? 0.55 : 0.35 }]} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  avatarBox: { width: 92, height: 102, borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle },
  barcodeRow: { flexDirection: 'row', alignItems: 'center', gap: 2.5, height: 11, marginTop: 4 },
  barcodeBar: { height: '100%', backgroundColor: colors.textSecondary, borderRadius: 1 },
});
