import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Accelerometer } from 'expo-sensors';
import { useCallback, useEffect, useReducer } from 'react';
import { Platform } from 'react-native';

import type { FocusVisualState } from '../components/FocusCanvas';
import type { SessionStatus } from '../types';

const gracePeriod = 5000;
const awakeTag = 'flipfocus-session';

interface Clock {
  state: FocusVisualState;
  target: number;
  elapsed: number;
  startedAt: number;
  endedAt: number;
  lastTick: number;
  graceUntil: number;
  simulated: boolean;
}

const initial: Clock = {
  state: 'idle', target: 0, elapsed: 0, startedAt: 0, endedAt: 0,
  lastTick: 0, graceUntil: 0, simulated: false,
};

type Event = 'arm' | 'tick' | 'down' | 'up' | 'finish' | 'completeDemo' | 'reset';
interface Action {
  event: Event;
  now: number;
  target?: number;
  simulated?: boolean;
}

function finish(clock: Clock, state: SessionStatus, endedAt: number): Clock {
  return { ...clock, state, endedAt, elapsed: state === 'completed' ? clock.target : clock.elapsed };
}

// Resolve deadlines before input so a late flip cannot revive an expired session.
function advance(clock: Clock, now: number): Clock {
  if (clock.state === 'grace') {
    if (now >= clock.graceUntil) return finish(clock, 'interrupted', clock.graceUntil);
    return { ...clock, lastTick: now };
  }
  if (clock.state !== 'focusing') return clock;
  const elapsed = clock.elapsed + Math.max(0, now - clock.lastTick);
  if (elapsed >= clock.target) return finish(clock, 'completed', now - (elapsed - clock.target));
  return { ...clock, elapsed, lastTick: now };
}

export function reduceClock(previous: Clock, { event, now, target, simulated }: Action): Clock {
  if (event === 'reset') return initial;
  if (previous.simulated && simulated === false) return previous;
  const clock = advance(previous, now);
  if (clock.state === 'idle' && target && (event === 'arm' || event === 'down')) {
    const armed: Clock = { ...initial, state: 'armed', target };
    if (event === 'arm') return armed;
    return { ...armed, state: 'focusing', startedAt: now, lastTick: now, simulated: true };
  }
  if (event === 'down' && (clock.state === 'armed' || clock.state === 'grace')) {
    return { ...clock, state: 'focusing', startedAt: clock.startedAt || now, lastTick: now, simulated: !!simulated };
  }
  if (event === 'up' && clock.state === 'focusing') {
    return { ...clock, state: 'grace', graceUntil: now + gracePeriod, simulated: !!simulated };
  }
  if (event === 'finish' && (clock.state === 'focusing' || clock.state === 'grace')) {
    return finish(clock, 'interrupted', now);
  }
  if (event === 'completeDemo' && (clock.state === 'focusing' || clock.state === 'grace')) {
    return finish(clock, 'completed', now);
  }
  return clock;
}

export function useFocusTimer(seconds: number) {
  const [clock, dispatch] = useReducer(reduceClock, initial);
  const { state, simulated } = clock;
  const running = state === 'focusing' || state === 'grace';
  const listening = (running || state === 'armed') && !simulated;
  const send = useCallback((event: Event) => {
    dispatch({ event, now: Date.now(), target: seconds * 1000, simulated: true });
  }, [seconds]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => dispatch({ event: 'tick', now: Date.now() }), 250);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (Platform.OS === 'web' || !running) return;
    const activation = activateKeepAwakeAsync(awakeTag);
    void activation.catch(() => undefined);
    return () => {
      void activation.then(() => deactivateKeepAwake(awakeTag)).catch(() => undefined);
    };
  }, [running]);

  useEffect(() => {
    if (state === 'grace' && Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
    }
  }, [state]);

  useEffect(() => {
    if (!listening || Platform.OS === 'web') return;
    let cancelled = false;
    let subscription: { remove: () => void } | undefined;
    let down = false;
    async function listen() {
      const available = await Accelerometer.isAvailableAsync();
      if (!available || cancelled) return;
      Accelerometer.setUpdateInterval(200);
      subscription = Accelerometer.addListener(({ z }) => {
        // Core Motion and Android's gravity-inclusive sensor use opposite signs.
        const towardFloor = Platform.OS === 'ios' ? z : -z;
        const next = towardFloor > (down ? .54 : .8);
        if (cancelled || next === down) return;
        down = next;
        dispatch({ event: down ? 'down' : 'up', now: Date.now(), simulated: false });
      });
    }
    // Simulator controls stay available on devices without sensor access.
    void listen().catch(() => undefined);
    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, [listening]);

  return {
    clock, send,
    remaining: Math.ceil((clock.target - clock.elapsed) / 1000),
    grace: Math.ceil((clock.graceUntil - clock.lastTick) / 1000),
    progress: clock.target ? Math.floor(clock.elapsed / 1000) * 1000 / clock.target : 0,
  };
}
