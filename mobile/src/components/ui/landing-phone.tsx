/**
 * Landing's picture (2026-11-28, the user, replacing the looping showcase of
 * the same day): **only part of an iPhone**. It rises from below when the
 * screen opens and stops with its upper part in view — LEFT's camera over a
 * winter landscape, "24 left" — while the rest dissolves into the page behind
 * the copy. It does nothing after that.
 *
 * Around it stand a viewfinder's marks in grey — four corner brackets and two
 * small crosses — so the whole screen reads as a camera's frame. They fade in
 * once the phone has arrived.
 *
 * The phone settles on a spring (it is not touched, but it is the screen's one
 * arrival and should land softly). Reduced motion: it fades in where it stands.
 */

import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { CameraMock } from '@/components/ui/camera-mock';
import { PhoneFrame } from '@/components/ui/phone-frame';
import { LandingPhone as T } from '@/constants/theme';
import { t } from '@/i18n';

/** Unsplash, Kira Laktionov — `assets/images/landing/CREDITS.md`. */
const PHOTO = require('@/assets/images/landing/mountains.jpg');

type LandingPhoneProps = {
  /** The room it has: from under the header down to the copy. */
  width: number;
  height: number;
};

export function LandingPhone({ width, height }: LandingPhoneProps) {
  const reduceMotion = useReducedMotion();
  /** 0 = below the edge, 1 = in place. */
  const arrived = useSharedValue(0);
  const marks = useSharedValue(0);

  useEffect(() => {
    arrived.value = reduceMotion
      ? withTiming(1, { duration: T.fadeMs, reduceMotion: ReduceMotion.Never })
      : withDelay(T.delayMs, withSpring(1, { ...T.spring, reduceMotion: ReduceMotion.Never }));
    marks.value = withDelay(
      T.marks.delayMs,
      withTiming(1, { duration: T.marks.fadeMs, reduceMotion: ReduceMotion.Never })
    );
  }, [arrived, marks, reduceMotion]);

  const travel = height * T.travel;
  const phone = useAnimatedStyle(
    () => ({
      opacity: reduceMotion ? arrived.value : Math.min(1, arrived.value * T.fadeInBy),
      transform: [{ translateY: reduceMotion ? 0 : (1 - arrived.value) * travel }],
    }),
    [reduceMotion, travel]
  );
  const marksStyle = useAnimatedStyle(() => ({ opacity: marks.value }));

  const phoneWidth = Math.min(T.maxWidth, Math.round(width * T.width));

  return (
    <View style={[styles.root, { width, height }]} pointerEvents="none">
      <Animated.View style={[styles.phone, { top: T.top }, phone]}>
        <PhoneFrame width={phoneWidth}>
          <CameraMock look={T.look} source={PHOTO} name={t('landing.showcaseName')} rollSize={T.roll} />
        </PhoneFrame>
      </Animated.View>

      {/* The lower part of the phone goes into the page, under the copy. */}
      <LinearGradient
        colors={T.fade.colors}
        locations={T.fade.locations}
        style={[styles.fade, { height: height * T.fade.share }]}
      />

      <Animated.View
        style={[StyleSheet.absoluteFill, marksStyle]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden>
        <Corner style={{ left: T.marks.inset, top: 0, borderLeftWidth: T.marks.stroke, borderTopWidth: T.marks.stroke }} />
        <Corner style={{ right: T.marks.inset, top: 0, borderRightWidth: T.marks.stroke, borderTopWidth: T.marks.stroke }} />
        <Corner style={{ left: T.marks.inset, bottom: T.marks.bottom, borderLeftWidth: T.marks.stroke, borderBottomWidth: T.marks.stroke }} />
        <Corner style={{ right: T.marks.inset, bottom: T.marks.bottom, borderRightWidth: T.marks.stroke, borderBottomWidth: T.marks.stroke }} />
        <Cross style={{ left: T.marks.inset, top: height * T.marks.crossAt }} />
        <Cross style={{ right: T.marks.inset, top: height * T.marks.crossAt }} />
      </Animated.View>
    </View>
  );
}

/** One of the frame's corners: two strokes of a square's outline. */
function Corner({ style }: { style: ViewStyle }) {
  return <View style={[styles.corner, style]} />;
}

/** A small "+", as a viewfinder marks the middle of an edge. */
function Cross({ style }: { style: ViewStyle }) {
  return (
    <View style={[styles.cross, style]}>
      <View style={styles.crossH} />
      <View style={styles.crossV} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    overflow: 'hidden',
    alignItems: 'center',
  },
  phone: {
    position: 'absolute',
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  corner: {
    position: 'absolute',
    width: T.marks.arm,
    height: T.marks.arm,
    borderColor: T.marks.color,
  },
  cross: {
    position: 'absolute',
    width: T.marks.cross,
    height: T.marks.cross,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossH: {
    position: 'absolute',
    width: T.marks.cross,
    height: T.marks.stroke,
    backgroundColor: T.marks.color,
  },
  crossV: {
    position: 'absolute',
    width: T.marks.stroke,
    height: T.marks.cross,
    backgroundColor: T.marks.color,
  },
});
