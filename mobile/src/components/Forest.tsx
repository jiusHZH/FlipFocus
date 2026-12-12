import React, { memo, useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Svg } from 'react-native-svg';

import { colors } from '../theme';
import { SessionStatus } from '../types';
import { Blossom } from './PlantGlyph';

type Scene = 'trail' | 'welcome' | 'grove';

interface ForestProps {
  scene: Scene;
  history?: SessionStatus[];
  warm?: boolean;
}

export function Pine({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${size})`}>
      <Ellipse cx="-9" cy="0" rx="21" ry="3" fill="#235338" opacity=".14" />
      <Path d="M-2 0L0-98L3 0Z" fill="#493B27" />
      <Path d="M0-113Q-5-91-14-82L-9-83Q-13-71-21-65L-12-66L-25-46L-17-48Q-23-33-32-28L-22-29L-35-15Q-21-8-8-16L-9-12L1-16Q14-8 22-13L34-12L21-33L29-31Q17-45 16-51L23-49L11-70L19-67Q10-77 9-86L14-84Z" fill={color} />
      <Path d="M0-113L-14-82L-9-83L-21-65L-12-66L-25-46L-17-48L-32-28L-22-29L-35-15L-8-25L-13-24L-1-42L-10-39L-1-60L-7-56L0-76Z" fill="#E6F7A3" opacity=".23" />
      <Path d="M4-63Q11-53 17-53L5-58M3-40Q15-31 22-31L7-35M-16-22L-2-29L-5-23Z" fill="#103F2A" opacity=".22" />
    </G>
  );
}

function Ridge({ y, color, height }: { y: number; color: string; height: number }) {
  const outline = Array.from({ length: 113 }, (_, i) => {
    const x = i * 11 - 410;
    const base = y - Math.min(Math.abs(x - 210) * .19, 53) + Math.sin(x / 42) * 7;
    const tip = base - height * (.5 + .23 * Math.cos(x * 9) + .22 * Math.sin(x * 11));
    return `L${x} ${base}l4 ${(tip - base) * .6}h-2L${x + 6} ${tip}L${x + 10} ${base - 6}h-2`;
  });
  return <Path d={`M-410 560${outline.join('')}V560Z`} fill={color} />;
}

function Mountains() {
  return (
    <G>
      <Path d="M-420 103L-113 65L-29 126L54 108L130 157L214 105L260 135L350 78L465 157L612 74L840 164V321H-420Z" fill="#C7E0BE" />
      <Path d="M-420 146L-64 114L43 159L109 112L126 100L151 82L174 110L184 113L226 161L255 142L276 153L338 121L446 162L605 101L840 148V310H-420Z" fill="#9DC8A7" />
      <Path d="M35 167L151 82L135 126L143 123L82 181ZM221 168L255 142L240 170L338 121L313 169L285 188Z" fill="#D3E9BF" />
      <Path d="M95 122L151 82L174 110L184 113L201 134L172 120L175 128L150 104L139 121L138 111L118 124L125 111ZM318 98L350 78L387 104L358 95L354 100L344 89Z" fill="#FFFFED" />
      <Path d="M-200 169Q-32 95 99 158T331 168T650 121V239H-200Z" fill="#89BA90" opacity=".64" />
      <Path d="M-20 156Q58 146 136 167L96 169Q166 176 283 163Q234 176 174 180H-20Z" fill="#FFFEED" opacity=".45" />
      <Ridge y={215} height={34} color="#80B58A" />
      <Ridge y={241} height={60} color="#539467" />
    </G>
  );
}

export function Hiker({ welcome = false }: { welcome?: boolean }) {
  return (
    <G transform={welcome ? 'translate(202 320) scale(.84 1.1)' : 'translate(202 326)'}>
      <Ellipse cx="-6" cy="30" rx="23" ry="5" fill="#756545" opacity=".18" />
      <Path d="M-7 9L-10 24M6 10L10 26" stroke="#253F30" strokeWidth="8" strokeLinecap="round" />
      <Path d="M-13 25L-8 26M8 29L15 29" stroke="#754729" strokeWidth="7" strokeLinecap="round" />
      <Path d="M-12-10Q-22-4-18 10M10-9Q15 2 22 1" stroke="#47784B" fill="none" strokeWidth="9" strokeLinecap="round" />
      <Path d="M-12-17Q0-24 12-15L16 13Q2 18-15 12Z" fill="#224C32" />
      <Circle cy="-25" r="15" fill="#463425" />
      <Path d="M-13-21Q-9-14 14-19L13-12L-13-13L-32-4L-28-10L-36-14Z" fill="#DB7635" />
      <Path d="M-22-28Q-17-33-14-33Q-12-50-2-47Q13-47 14-34L23-28Q17-20-10-22Q-22-24-22-28" fill="#F5BB4B" />
      <Path d="M-15-34Q0-29 14-35L16-30Q2-24-17-30Z" fill="#9A542A" />
      <Path d="M-14-32Q-26-37-24-45Q-13-44-14-32M-14-32Q-14-43-7-43Q-7-34-14-32" fill="#467946" />
      <Rect x="-14" y="-13" width="25" height="26" rx="7" fill="#A55A28" />
      <Rect x="-12" y="-12" width="21" height="22" rx="6" fill="#E29739" />
      <Path d="M-13-6Q-3 1 10-6V-10Q10-15-1-15Q-15-15-13-6" fill="#FFD075" />
      <Rect x="-4" y="-6" width="5" height="7" rx="2" fill="#805128" />
      <Path d="M23-10L21 29" stroke="#744627" strokeWidth="2.5" strokeLinecap="round" />
      <Circle cx="22" cy="0" r="4" fill="#FFCF98" />
    </G>
  );
}

function Trail({ history = [], welcome }: Pick<ForestProps, 'history'> & { welcome: boolean }) {
  return (
    <G>
      <Path d="M221 202C307 201 309 223 211 233S105 252 193 260C356 271 330 311 247 327Q159 348 289 420H136Q109 344 218 308C298 284 268 282 177 270C64 253 117 232 205 227S281 206 221 205Z" fill="#FFFDF0" />
      <Path d="M222 204C295 204 308 223 207 230S96 253 186 265C324 277 298 298 231 317Q155 343 215 410" stroke="#CFBB84" strokeDasharray="3 6" strokeLinecap="round" fill="none" strokeWidth="1.6" opacity=".68" />
      {!welcome && [[275, 300, 11], [150, 257, 9], [251, 225, 7]].map(([x, y, r], i) => (
        <G key={x} transform={`translate(${x} ${y}) scale(${r / 10})`}>
          <Circle r="11" fill="#FFFDF4" stroke="#D2E1B7" strokeWidth="1.4" />
          {history[i] === 'completed' && (
            <G>
              <Circle r="9" fill={colors.primary} />
              <Path d="M-4 0L-1 3L5-4" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
            </G>
          )}
          {history[i] === 'interrupted' && <Path d="M0 6V-6M0-1L-5-5M0 2L5-2" stroke={colors.warning} strokeWidth="2.5" />}
          {!history[i] && <Circle r="4" fill={colors.grass} />}
        </G>
      ))}
      <Hiker welcome={welcome} />
    </G>
  );
}

function Meadow() {
  return (
    <G>
      <Path d="M-410 170Q-90 152 142 207Q198 220 291 196Q466 146 840 160V450H-410Z" fill="#B5D98A" />
      <Path d="M-410 165Q-90 152 142 207T509 230Q255 208 154 240T-410 297Z" fill="#88C07D" />
      <Path d="M-410 310Q-42 176 90 256T477 244T840 208V454H-410Z" fill="#9ECE80" />
      <Path d="M-410 330Q-72 227 123 284T491 255T840 308V450H-410Z" fill="#CBE696" />
      <Path d="M-410 255Q-6 214 154 343L73 313Q263 388 447 271L402 302L840 232V450H-410Z" fill="#84BD74" />
      <Path d="M-410 264Q-94 248 91 333T474 287L840 255V450H-410Z" fill="#589F65" />
      <Path d="M-410 318Q-27 287 103 370T457 303L840 251V449H-410Z" fill="#397E50" />
      <Path d="M102 280l28 2-9 2M220 250l45-5-19 6M293 326l47-17-16 12M139 303l-30-10 42 10M149 321l-52-17 46 20" fill="#F8F7BA" />
    </G>
  );
}

function Understory({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      {[-70, -48, -22, 5, 38, 60].map((angle, i) => (
        <G transform={`rotate(${angle}) scale(${i % 2 ? .8 : 1})`} key={angle}>
          <Path d="M0 0Q-20-16-4-52Q17-30 0 0" fill={['#275F3C', '#4D9455', '#347D49'][i % 3]} />
          <Path d="M0 0L-4-52Q17-30 0 0" fill="#163E2C" opacity=".25" />
          <Path d="M0-1L-3-39" stroke="#A9CB78" strokeWidth="1" />
        </G>
      ))}
      <Path d="M-14 0L-21-31M9 0L12-23" stroke="#BBD36C" strokeWidth="2" />
      <Blossom x={-21} y={-31} size={.85} />
      <Blossom x={12} y={-23} />
    </G>
  );
}

function Woods({ tall }: { tall: boolean }) {
  return (
    <G>
      {[-3, -2, -1, 0, 1, 2, 3, 4].map(i => (
        <Pine key={i} x={i < 1 ? i * 112 - 55 : 370 + i * 112} y={300} size={2.15 + Math.sin(i) * .6} color="#397C50" />
      ))}
      <Pine x={101} y={223} size={.55} color="#488753" />
      <Pine x={314} y={230} size={.74} color="#448956" />
      <Pine x={77} y={258} size={1.1} color="#34754D" />
      <Pine x={349} y={260} size={1.39} color="#34784C" />
      <Pine x={tall ? -26 : 38} y={296} size={tall ? 4.6 : 2.04} color="#246342" />
      <Pine x={tall ? 444 : 395} y={322} size={tall ? 4.3 : 2.12} color="#205C40" />
      <Pine x={tall ? -94 : -15} y={350} size={tall ? 5.8 : 2.96} color="#184E36" />
      <Pine x={tall ? 522 : 451} y={349} size={tall ? 6 : 3.15} color="#184E36" />
      <Pine x={92} y={331} size={.86} color="#377A43" />
      <Pine x={338} y={351} size={1.04} color="#2D7046" />
      {Array.from({ length: 36 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 210 + side * (75 + (i * 39) % 137);
        const y = 288 + (i * 31) % 103;
        return (
          <G key={i} transform={`translate(${x} ${y})`}>
            <Path d="M0 0L-4-9L1-4L3-12L4-4L9-6L5 0" fill={i % 3 ? '#518D47' : '#EBF49D'} />
            {i % 4 < 2 && <Blossom x={2} y={-11} size={.4} />}
          </G>
        );
      })}
      {[-290, -160, -30, 50, 117, 307, 390, 477, 577, 705].map(x => (
        <Understory key={x} x={x} y={x === 117 || x === 307 ? 416 : 391} scale={1.6 + Math.cos(x) * .7} />
      ))}
    </G>
  );
}

export const Forest = memo(function Forest({ scene, history, warm }: ForestProps) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [ratio, setRatio] = useState(1);
  const grove = scene === 'grove';
  const welcome = scene === 'welcome';
  const height = grove ? 840 : 420;
  const width = Math.max(374, Math.min(1220, height * ratio));
  const sunX = welcome ? 317 : 250;
  const sunY = grove ? 258 : welcome ? 151 : 85;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={({ nativeEvent: { layout } }) => {
      if (layout.height && layout.width) setRatio(layout.width / layout.height);
    }}>
      <Svg width="100%" height="100%" viewBox={`${210 - width / 2} 0 ${width} ${height}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={`sky${id}`} x1="0" y1="0" x2="0" y2="100%">
            <Stop stopColor={warm ? '#FCE5B9' : '#C6EAD1'} />
            <Stop offset={grove ? .43 : .38} stopColor="#FFFDE5" />
            <Stop offset="1" stopColor={warm ? '#FFF5DA' : '#F9FCEB'} />
          </LinearGradient>
          <RadialGradient id={`light${id}`} cx=".5" cy=".5" r=".5">
            <Stop stopColor="#FFFAB6" />
            <Stop offset="1" stopColor="#FFFED7" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="-410" width="1250" height={height} fill={`url(#sky${id})`} />
        <Circle cx={sunX} cy={sunY} r="140" fill={`url(#light${id})`} />
        <Circle cx={sunX} cy={sunY} r="32" fill="#FFFEEC" />
        <G transform={`translate(0 ${sunY - 85})`}>
          <Path d="M-126 93Q-10 86 8 75Q20 56 51 71Q82 71 102 83L153 91L50 87ZM249 110Q287 107 303 94Q339 91 345 80Q369 65 403 82L540 92L359 100Z" fill="#FFFEF6" opacity=".83" />
          <Path transform={welcome ? 'translate(-37 -20)' : undefined} d="M84 49q7-3 13 3q2-8 10-9M110 61q5-3 9 2q2-6 8-7M72 66q3-2 7 2q2-5 6-5" stroke="#527D56" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </G>
        <G transform={grove ? 'translate(0 215)' : welcome ? 'translate(0 96) scale(1 .74)' : undefined}>
          <Mountains />
          <Meadow />
          {!grove && <Trail history={history} welcome={welcome} />}
          <Woods tall={grove} />
        </G>
        {grove && (
          <G>
            <Path d="M-410 432Q-46 420 108 539Q210 586 319 530Q549 403 840 465V850H-410Z" fill="#BADF92" />
            <Path d="M-410 476Q-71 476 105 560T482 515L840 480V850H-410Z" fill="#DEEFBA" />
            <Path d="M-410 547Q-28 518 139 600Q370 534 840 510V850H-410Z" fill={warm ? '#FFF3D6' : '#F4F9DF'} />
            {[-109, 1, 397, 508].map(x => <Understory key={x} x={x} y={656} scale={1.85} />)}
            {[-90, 25, 109, 319, 406, 530].map(x => <Understory key={x} x={x} y={934} scale={2.4} />)}
          </G>
        )}
      </Svg>
    </View>
  );
});
