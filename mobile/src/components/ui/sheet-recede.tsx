/**
 * The app stepping back while a sheet is up (2026-11-29, the user: "the whole
 * rest of the app in the background shrinks a bit and looks like it goes to
 * the background").
 *
 * The system does this by itself for a full-height sheet, but LEFT's sheets
 * are as tall as their content, and behind those iOS leaves the app as it
 * is. So the root Stack is wrapped in this: while one of the sheet routes is
 * on top, everything under it scales down a little, rounds its corners and
 * dims, on `Springs.settle`; it comes back the same way.
 *
 * The sheet itself is presented by the system above the window's content, so
 * it is not scaled with it. Reduced motion: the app only dims.
 *
 * **Not seen on a device** — in particular that the native sheet really stays
 * out of the transform.
 */

import { useSegments } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { SheetRecede as T, Springs } from '@/constants/theme';

/** The root routes presented as native sheets (`app/_layout.tsx`). */
const SHEETS: ReadonlySet<string> = new Set([
  'code-sheet',
  'invite-sheet',
  'language-sheet',
  'name-sheet',
  'time-sheet',
]);

export function SheetRecede({ children }: { children: ReactNode }) {
  const segments = useSegments() as readonly string[];
  const open = SHEETS.has(segments[0] ?? '');
  const reduceMotion = useReducedMotion();

  const back = useSharedValue(0);
  useEffect(() => {
    back.value = withSpring(open ? 1 : 0, Springs.settle);
  }, [open, back]);

  const receding = useAnimatedStyle(() => {
    const scale = reduceMotion ? 1 : 1 - (1 - T.scale) * back.value;
    return {
      borderRadius: reduceMotion ? 0 : T.radius * back.value,
      transform: [{ scale }],
    };
  }, [reduceMotion]);
  const dim = useAnimatedStyle(() => ({ opacity: T.dim * back.value }));

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.app, receding]}>
        {children}
        <Animated.View style={[styles.dim, dim]} pointerEvents="none" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: T.behind,
  },
  app: {
    flex: 1,
    overflow: 'hidden',
  },
  dim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: T.behind,
  },
});
