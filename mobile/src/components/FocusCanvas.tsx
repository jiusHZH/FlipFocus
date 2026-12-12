import React, { useEffect, useRef } from 'react';
import { Animated, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Circle, Ellipse, G, Path, Svg } from 'react-native-svg';

import { PlantSpecies, SessionStatus } from '../types';
import { Forest } from './Forest';
import { Blossom, PlantArt } from './PlantGlyph';

export type FocusVisualState = 'idle' | 'armed' | 'focusing' | 'grace' | SessionStatus;

interface CanvasProps {
  state: FocusVisualState;
  species?: PlantSpecies;
  progress?: number;
  timeLabel?: string;
  history?: SessionStatus[];
}

export function FocusCanvas({ state, species = 'sprout', progress = 0, history, timeLabel }: CanvasProps) {
  const { width, height } = useWindowDimensions();
  const size = Math.min(width * .64, height * .34, 310);
  const complete = state === 'completed';
  const interrupted = state === 'interrupted';
  const warm = state === 'grace' || interrupted;
  const growth = useRef(new Animated.Value(0)).current;
  const scale = complete || interrupted ? 1 : state === 'armed' ? .24 : .5 + progress * .5;

  useEffect(() => {
    const animation = Animated.timing(growth, { toValue: scale, duration: 620, useNativeDriver: Platform.OS !== 'web' });
    animation.start();
    return () => animation.stop();
  }, [scale, growth]);

  if (timeLabel !== undefined || (state === 'idle' && !history)) {
    return (
      <View style={{ height: 260, alignItems: 'center' }}>
        <Forest scene="trail" warm={warm} />
        <Text style={{ fontSize: 28, marginTop: 16 }}>{timeLabel}</Text>
      </View>
    );
  }
  if (state === 'idle') return <Forest scene="trail" history={history} />;
  return (
    <View pointerEvents="none" style={styles.grove}>
      <Forest scene="grove" warm={warm} />
      <View style={{ position: 'absolute', bottom: '30%', width: size, height: size }}>
        <Svg width={size} height={size} viewBox="0 0 140 140" style={StyleSheet.absoluteFill}>
          <Ellipse cx="70" cy="127" rx="61" ry="10" fill="#4B7F45" opacity=".16" />
          <Path d="M12 125Q23 114 33 116Q50 103 75 111Q96 105 111 117Q122 114 128 124Q77 140 12 125" fill={warm ? '#B89553' : '#729A45'} />
          <Path d="M12 125Q23 114 33 116Q50 103 75 111Q96 105 111 117Q69 112 45 123L49 119Z" fill="#B7D868" />
          <Ellipse cx="70" cy="118" rx="17" ry="4" fill="#735637" />
          <Blossom x={38} y={118} size={.56} />
          <Blossom x={96} y={117} size={.7} />
          {state === 'armed' && <Ellipse cx="70" cy="114" rx="7" ry="5" fill="#BC7840" />}
          {complete && (
            <G>
              <Blossom x={26} y={112} />
              <Blossom x={108} y={109} size={1.2} />
              <Blossom x={54} y={123} size={.7} />
              <Circle cx="87" cy="121" r="4" fill="#E7A342" />
            </G>
          )}
          {!warm && [6, 28, 43, 105, 121, 131].map((x, i) => (
            <Path key={x} transform={`translate(${x} ${18 + (i * 37) % 80})`} fill="#FFFEE4" d="M0-5Q0 0 4 0Q0 0 0 6Q0 0-4 0Q0 0 0-5" />
          ))}
        </Svg>
        <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: '50% 84%', transform: [{ scale: growth }, { rotate: warm ? '9deg' : '0deg' }] }]}>
          <Svg width={size} height={size} viewBox="0 0 140 140">
            <G transform="translate(12 11) scale(1.16)">
              <PlantArt species={state === 'armed' ? 'sprout' : species} withered={interrupted} />
            </G>
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grove: { ...StyleSheet.absoluteFill, alignItems: 'center', backgroundColor: '#F4F9DF' },
});
