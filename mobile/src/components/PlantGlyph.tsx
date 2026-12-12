import React from 'react';
import { Circle, Ellipse, G, Path, Svg } from 'react-native-svg';

import { colors } from '../theme';
import { PlantSpecies } from '../types';

interface PlantProps {
  species: PlantSpecies;
  color?: string;
  withered?: boolean;
}

export function Blossom({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${size})`}>
      {[0, 72, 144, 216, 288].map(angle => (
        <Ellipse key={angle} cy="-3.5" rx="2.6" ry="3.6" fill="#FFFDF2" transform={`rotate(${angle})`} />
      ))}
      <Circle r="2.6" fill="#F5B748" />
    </G>
  );
}

function Frond({ color }: { color: string }) {
  return (
    <G fill={color}>
      <Path d="M0 0Q-9-40 5-73" fill="none" stroke={color} strokeWidth="2.4" />
      {[0, 1, 2, 3, 4, 5].map(i => (
        <G key={i} transform={`translate(${(i - 2) ** 2 * 0.6 - 4} ${-16 - i * 9}) scale(${1.15 - i * 0.1})`}>
          <Path d="M0 0Q-14 0-17-15Q-4-14 0 0M0-3Q14-4 17-19Q4-17 0-3" />
          <Path d="M0 0L-12-10M0-3L11-13" stroke="#FFFECC" opacity=".38" />
        </G>
      ))}
      <Path d="M4-69Q-3-84 14-92Q15-78 4-69" />
    </G>
  );
}

function MonsteraLeaf({ color }: { color: string }) {
  return (
    <G>
      <Path fill={color} d="M0 0C-19 11-34-1-30-19L-14-17L-28-25L-24-33L-10-27L-21-39Q-15-50 0-56Q14-51 21-41L9-29L25-35L28-26L14-17L30-20C36-3 20 11 0 0" />
      <Path fill="#D6F284" opacity=".28" d="M0 0C-19 11-34-1-30-19L-14-17L-28-25L-24-33L-10-27L-21-39Q-15-50 0-56Z" />
      <Path stroke="#D8ED9C" strokeWidth="1.6" fill="none" d="M0 1V-50M-19-8Q-4-8 0-18Q6-10 20-8M-8-38L0-43L9-38" />
    </G>
  );
}

function Crown({ color }: { color: string }) {
  return (
    <G>
      <Path fill={color} d="M-27 0Q-32-11-17-14C-13-26 10-28 15-17Q28-16 26-6Q32 1 16 3Q0 6-27 0" />
      <Path fill="#D9F498" opacity=".48" d="M-27-6Q-26-13-17-14C-13-26 10-28 15-17L5-15L7-12L-9-13Z" />
      <Path fill="#184D34" opacity=".38" d="M-26 0L-8-4L-9-1Q10-9 27-5Q31 8-26 0" />
    </G>
  );
}

// Shared 100 × 100 drawing space. Stems meet the ground at (50, 92).
export function PlantArt({ species, color = colors.primary, withered }: PlantProps) {
  if (withered) {
    return (
      <G>
        <Path d="M50 93L46 63L57 44L52 23L63 17M48 73L28 59L24 43M28 59L14 54M52 53L74 44L80 31M56 43L41 34" fill="none" stroke="#A36F43" strokeWidth="4" strokeLinecap="round" />
        <Path d="M24 43Q10 42 11 29Q24 29 24 43M80 31Q74 16 90 17Q92 27 80 31M58 86Q74 75 83 85Q73 94 58 86" fill={colors.warning} />
      </G>
    );
  }

  switch (species) {
    case 'sprout':
      return (
        <G>
          <Path d="M50 92Q43 53 58 34" stroke={colors.primaryDark} strokeWidth="5" fill="none" />
          <Path d="M51 50Q47 9 94 11Q91 57 51 50" fill="#77B856" />
          <Path d="M51 50Q73 20 94 11Q91 57 51 50" fill={colors.primaryLight} />
          <Path d="M49 64Q7 65 6 24Q51 24 49 64" fill={color} />
          <Path d="M49 64Q46 30 6 24Q35 37 49 64" fill="#C3EC8A" opacity=".44" />
          <Path d="M16 34Q37 46 48 64M52 49Q66 29 83 21" stroke="#D3F097" strokeWidth="2" fill="none" />
        </G>
      );
    case 'fern':
      return (
        <G transform="translate(50 93)">
          <G transform="rotate(-39) scale(.7)"><Frond color={colors.primaryDark} /></G>
          <G transform="rotate(34) scale(.72)"><Frond color="#72AA55" /></G>
          <Frond color={color} />
        </G>
      );
    case 'monstera':
      return (
        <G>
          <Path d="M50 92L49 38M50 92Q42 67 26 59M50 92Q58 69 77 60" stroke={colors.primaryDark} strokeWidth="3.5" fill="none" />
          <G transform="translate(49 51) rotate(9) scale(.86)"><MonsteraLeaf color={color} /></G>
          <G transform="translate(38 69) rotate(-42) scale(.7)"><MonsteraLeaf color={colors.primaryDark} /></G>
          <G transform="translate(62 74) rotate(48) scale(.64)"><MonsteraLeaf color="#61A65B" /></G>
        </G>
      );
    case 'bonsai':
      return (
        <G>
          <Path d="M30 92Q55 78 41 64Q27 47 48 41Q61 36 47 19Q76 38 55 48Q42 54 54 62Q67 71 56 84L72 92Z" fill="#906240" />
          <Path d="M43 57L22 44M51 66Q73 65 78 50" fill="none" stroke="#805A3A" strokeWidth="5" />
          <G transform="translate(24 48) scale(.82)"><Crown color={color} /></G>
          <G transform="translate(76 54) scale(.82)"><Crown color={colors.primaryDark} /></G>
          <G transform="translate(51 29)"><Crown color={colors.primaryLight} /></G>
        </G>
      );
    case 'cactus':
      return (
        <G fill="none" strokeLinecap="round">
          <Path d="M42 56Q15 62 16 35M57 68Q85 70 84 45" stroke={colors.primaryDark} strokeWidth="17" />
          <Path d="M42 54Q15 56 16 35M57 65Q84 67 84 45" stroke={colors.grass} strokeWidth="5" />
          <Path d="M35 92V31C35 9 65 9 65 31V92Z" fill={color} />
          <Path d="M42 90V32Q42 15 50 19V90" stroke="#A5D977" strokeWidth="4" />
          <Path d="M58 89V28" stroke="#DCF9B7" strokeWidth="2" strokeDasharray="2 8" />
          <Blossom x={55} y={13} size={1.5} />
        </G>
      );
    case 'bamboo':
      return (
        <G>
          {[0, 1, 2].map(i => (
            <G key={i} transform={`translate(${35 + i * 14} 92) rotate(${i * 11 - 10}) scale(${i === 1 ? 1 : .7})`}>
              <Path d="M0 0V-85" stroke={i === 1 ? color : colors.primaryLight} strokeWidth="10" />
              <Path d="M-2 0V-85" stroke="#CFEB90" strokeWidth="2" />
              <Path d="M-6-22H6M-6-49H6M-6-76H6" stroke="#E2F7BA" strokeWidth="3" />
              <Path d="M0-49Q-10-72-32-70Q-25-50 0-49M0-76Q17-91 34-87Q24-74 0-76M0-22Q18-45 34-39Q22-24 0-22" fill={i === 1 ? colors.primaryDark : color} />
            </G>
          ))}
        </G>
      );
  }
}

export function PlantGlyph({ size = 56, ...props }: PlantProps & { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Ellipse cx="50" cy="92" rx="27" ry="5" fill={colors.primaryDark} opacity=".14" />
      <PlantArt {...props} />
    </Svg>
  );
}
