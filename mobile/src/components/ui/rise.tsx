/**
 * Rise — a block of an onboarding screen, arriving with it.
 *
 * Onboarding screens are transparent over one travelling glow, so the native
 * transition is off (see the onboarding layout): the old screen is gone at
 * once, and what says "next" is the new screen's blocks coming in from the
 * right, one a beat after the other in reading order (`index`), on a
 * critically damped spring. Going back shows the earlier screen as it was —
 * it is still mounted, and nothing replays.
 *
 * A transform and an opacity on a shared value, not a layout `entering`
 * animation: Skia canvases inside an entering block sometimes stayed blank
 * until the next render (03's look pictures).
 *
 * Reduced motion: a short fade in place.
 */

import { useEffect, type PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Transitions } from '@/constants/theme';

const T = Transitions.arrive;

type RiseProps = PropsWithChildren<{
  /** Place in the screen's reading order; each step waits one stagger longer. */
  index?: number;
  style?: StyleProp<ViewStyle>;
}>;

export function Rise({ index = 0, style, children }: RiseProps) {
  const reduceMotion = useReducedMotion();
  /** 0 = still to the right, 1 = in place. */
  const arrived = useSharedValue(0);

  useEffect(() => {
    arrived.value = reduceMotion
      ? withTiming(1, { duration: T.fadeMs, reduceMotion: ReduceMotion.Never })
      : withDelay(
          index * T.stagger,
          withSpring(1, { ...T.spring, reduceMotion: ReduceMotion.Never })
        );
  }, [arrived, index, reduceMotion]);

  const arriving = useAnimatedStyle(
    () => ({
      opacity: arrived.value,
      transform: [{ translateX: reduceMotion ? 0 : (1 - arrived.value) * T.travel }],
    }),
    [reduceMotion]
  );

  return <Animated.View style={[style, arriving]}>{children}</Animated.View>;
}
