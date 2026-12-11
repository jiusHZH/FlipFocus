import React from 'react';
import { Circle, Ellipse, G, Path, Rect, Svg } from 'react-native-svg';

import { colors } from '../theme';
import { PlantSpecies } from '../types';

export function PlantGlyph({
  species,
  color = colors.primary,
  size = 56,
  withered = false,
}: {
  species: PlantSpecies;
  color?: string;
  size?: number;
  withered?: boolean;
}) {
  if (withered) {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Ellipse cx="32" cy="57" rx="15" ry="3" fill={colors.borderSubtle} opacity={0.65} />
        <Path d="M31 56 C30 44 34 34 31 19 M32 39 L20 28 M32 31 L43 22 M30 48 L22 43" fill="none" stroke={colors.warning} strokeWidth="3.2" strokeLinecap="round" />
        <Path d="M20 28 C13 29 13 22 14 19 C20 19 23 23 20 28Z M43 22 C43 15 49 14 52 15 C51 21 48 24 43 22Z M22 43 C16 45 13 40 13 37 C19 36 22 38 22 43Z" fill="#C99A62" />
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Ellipse cx="32" cy="58" rx="18" ry="3.2" fill={colors.primaryDark} opacity={0.12} />
      {species === 'monstera' && (
        <G>
          <Path d="M32 55 L32 24 M32 43 L19 31 M33 39 L47 25" stroke={colors.primaryDark} strokeWidth="2.5" strokeLinecap="round" />
          <Path d="M31 27 C18 30 10 20 14 8 C25 8 34 15 31 27Z M20 13 L29 25 M16 18 L25 20" fill={color} stroke={colors.primaryDark} strokeWidth="1" />
          <Path d="M18 35 C6 36 4 25 9 18 C19 20 25 27 18 35Z M10 23 L18 33" fill={color} />
          <Path d="M44 30 C34 22 40 10 52 8 C57 20 53 29 44 30Z M51 14 L44 27 M53 21 L46 20" fill={color} stroke={colors.primaryDark} strokeWidth="1" />
        </G>
      )}
      {species === 'fern' && (
        <G>
          <Path d="M31 56 C32 42 33 27 37 9 M31 51 C25 38 19 28 11 20 M33 48 C42 38 47 29 51 18" fill="none" stroke={colors.primaryDark} strokeWidth="2" strokeLinecap="round" />
          {[[35, 15, -35], [33, 23, 25], [32, 31, -35], [25, 34, -50], [20, 28, 35], [43, 33, 35], [47, 25, -30]].map(([x, y, r], index) => (
            <Ellipse key={index} cx={x} cy={y} rx="4" ry="9" fill={color} transform={`rotate(${r} ${x} ${y})`} />
          ))}
        </G>
      )}
      {species === 'sprout' && (
        <G>
          <Path d="M32 56 C32 45 31 35 33 24" fill="none" stroke={colors.primaryDark} strokeWidth="3" strokeLinecap="round" />
          <Path d="M32 35 C18 36 12 27 14 17 C27 15 35 23 32 35Z" fill={color} />
          <Path d="M33 27 C33 15 42 9 53 12 C53 24 44 31 33 27Z" fill={colors.primaryLight} />
          <Path d="M18 22 L30 33 M49 16 L35 26" stroke={colors.primaryDark} strokeWidth="1.3" opacity={0.55} />
        </G>
      )}
      {species === 'cactus' && (
        <G>
          <Rect x="26" y="12" width="14" height="44" rx="7" fill={color} />
          <Path d="M27 35 L18 35 C12 35 12 29 12 25 L12 21 M39 42 L48 42 C54 42 54 35 54 31 L54 28" fill="none" stroke={color} strokeWidth="9" strokeLinecap="round" />
          <Path d="M31 18 L31 24 M36 31 L36 37 M19 29 L19 25 M47 35 L47 31" stroke={colors.bgMintAccent} strokeWidth="1.4" strokeLinecap="round" />
          <Path d="M26 12 C26 7 29 5 33 5 C38 5 40 8 40 12" fill={colors.primaryLight} />
        </G>
      )}
      {species === 'bonsai' && (
        <G>
          <Path d="M29 56 C34 47 26 41 33 32 C37 27 35 22 36 17 M32 38 L20 31 M34 29 L46 24" fill="none" stroke="#876544" strokeWidth="5" strokeLinecap="round" />
          <Circle cx="20" cy="27" r="12" fill={color} />
          <Circle cx="35" cy="18" r="14" fill={colors.primaryLight} />
          <Circle cx="48" cy="24" r="11" fill={color} />
          <Circle cx="31" cy="29" r="12" fill={color} />
          <Path d="M22 55 L43 55 L40 61 L25 61Z" fill="#B98A5F" />
        </G>
      )}
      {species === 'bamboo' && (
        <G>
          <Path d="M26 56 L28 8 M40 56 L38 16" stroke={color} strokeWidth="6" strokeLinecap="round" />
          <Path d="M24 42 L31 42 M25 27 L31 27 M36 45 L43 45 M35 31 L41 31" stroke={colors.bgMintAccent} strokeWidth="2" />
          <Path d="M28 21 C17 21 13 14 14 8 C24 8 29 12 28 21Z M29 34 C18 37 13 31 12 25 C21 22 28 25 29 34Z M39 27 C41 17 49 14 55 17 C53 26 47 30 39 27Z M39 42 C45 34 53 35 57 39 C53 47 46 48 39 42Z" fill={colors.primaryLight} />
        </G>
      )}
    </Svg>
  );
}
