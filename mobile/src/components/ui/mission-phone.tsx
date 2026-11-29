/**
 * The Missions screen's picture while missions are off (2026-11-29, the user:
 * "a mock similar like on the login screen coming from the bottom", "the
 * mission bigger than the iPhone so that it looks like it comes out of the
 * screen"). The top of an iPhone rises from below with LEFT's camera in it —
 * this event's name, look and roll over a dance floor — and then one mission
 * pops out of it: "Next photo: the best dancer", wider than the phone, a
 * little askew, with a shadow under it.
 *
 * Like `LandingPhone` it does nothing after its arrival. Reduced motion: phone
 * and note fade in where they stand.
 */

import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import { MissionPhone as T } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';
import type { FilmLook } from '@/lib/events';
import type { RollSize } from '@/lib/roll';

/** A dance floor — `assets/images/reveal/CREDITS.md`. */
const PHOTO = require('@/assets/images/reveal/reveal-dance.jpg');

type MissionPhoneProps = {
  /** The room it has; the phone is cut off at the bottom edge. */
  width: number;
  height: number;
  look: FilmLook;
  name: string;
  rollSize: RollSize;
};

export function MissionPhone({ width, height, look, name, rollSize }: MissionPhoneProps) {
  const reduceMotion = useReducedMotion();
  /** 0 = below the edge, 1 = in place. */
  const arrived = useSharedValue(0);
  /** 0 = still inside the screen, 1 = out in front of it. */
  const popped = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      arrived.value = withTiming(1, { duration: T.fadeMs, reduceMotion: ReduceMotion.Never });
      popped.value = withDelay(
        T.fadeMs,
        withTiming(1, { duration: T.fadeMs, reduceMotion: ReduceMotion.Never })
      );
      return;
    }
    arrived.value = withDelay(T.delayMs, withSpring(1, { ...T.spring, reduceMotion: ReduceMotion.Never }));
    popped.value = withDelay(
      T.note.delayMs,
      withSpring(1, { ...T.note.spring, reduceMotion: ReduceMotion.Never })
    );
  }, [arrived, popped, reduceMotion]);

  const travel = height * T.travel;
  const phone = useAnimatedStyle(
    () => ({
      opacity: reduceMotion ? arrived.value : Math.min(1, arrived.value * T.fadeInBy),
      transform: [{ translateY: reduceMotion ? 0 : (1 - arrived.value) * travel }],
    }),
    [reduceMotion, travel]
  );
  const note = useAnimatedStyle(
    () => ({
      opacity: Math.min(1, Math.max(0, popped.value) * T.note.fadeInBy),
      transform: reduceMotion
        ? [{ rotate: `${T.note.tilt}deg` }]
        : [
            { translateY: (1 - popped.value) * T.note.rise },
            { scale: T.note.fromScale + (1 - T.note.fromScale) * popped.value },
            { rotate: `${T.note.tilt}deg` },
          ],
    }),
    [reduceMotion]
  );

  const phoneWidth = Math.min(T.maxWidth, Math.round(width * T.width));
  const noteWidth = Math.min(width - T.note.edge * 2, Math.round(phoneWidth * T.note.width));

  return (
    <View
      style={[styles.root, { width, height }]}
      pointerEvents="none"
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('missions.mockA11y')}>
      <Animated.View style={[styles.phone, { top: T.top }, phone]}>
        <PhoneFrame width={phoneWidth}>
          <CameraMock look={look} source={PHOTO} name={name} rollSize={rollSize} />
        </PhoneFrame>
      </Animated.View>

      {/* The lower part of the phone goes into the page. */}
      <LinearGradient
        colors={T.fade.colors}
        locations={T.fade.locations}
        style={[styles.fade, { height: height * T.fade.share }]}
      />

      {/* The mission, out in front of the screen: wider than the phone. */}
      <Animated.View
        style={[styles.note, { width: noteWidth, top: T.top + phoneWidth * T.note.at }, note]}>
        <View style={styles.noteIcon}>
          <Feather name="target" size={T.note.iconSize} color={T.note.iconColor} />
        </View>
        <Text style={styles.noteText} numberOfLines={2}>
          {t('missions.armed', { body: t('missions.mockMission') })}
        </Text>
      </Animated.View>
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
  note: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.note.gap,
    paddingVertical: T.note.paddingY,
    paddingLeft: T.note.paddingLeft,
    paddingRight: T.note.paddingRight,
    borderRadius: T.note.radius,
    borderWidth: 1,
    borderColor: T.note.border,
    backgroundColor: T.note.bg,
    ...T.note.shadow,
  },
  noteIcon: {
    width: T.note.iconTile,
    height: T.note.iconTile,
    borderRadius: T.note.iconTile / 2,
    backgroundColor: T.note.iconBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteText: {
    ...Typography.body,
    fontFamily: T.note.fontFamily,
    fontSize: T.note.fontSize,
    lineHeight: T.note.lineHeight,
    color: T.note.color,
    flex: 1,
  },
});
