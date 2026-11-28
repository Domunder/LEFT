/**
 * 03's showcase: three sample prints in a loose stack, all drawn in one look
 * (`LookPreview`, the camera's own shader).
 *
 * **Picking a look reshuffles the stack**: the front print goes to the back,
 * the others move up, each a beat after the one in front of it — so a choice
 * visibly does something, and after three choices every picture has been seen
 * in front. Tapping the chosen look again turns the stack too. The look itself
 * changes at once; the motion is what draws the eye to it.
 *
 * Nothing is ever scaled above its drawn size: the whole stack used to lift to
 * 1.04 on a choice, and the prints' canvases went soft while it did (the user,
 * 2026-11-28).
 *
 * A print's place is a slot (0 = front). Each print holds its slot in a shared
 * value and springs to the next one; position, tilt, size and stacking order
 * are read from the slot, so a print passing from front to back slides behind
 * the others on the way.
 *
 * Reduced motion: nothing moves, only the look changes.
 */

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';

import { LookPreview } from '@/components/ui/look-preview';
import { LookPicker as T } from '@/constants/theme';
import type { FilmLook } from '@/lib/events';

const COUNT = T.slots.length;
const SLOTS = [0, 1, 2];
const XS = T.slots.map((slot) => slot.x);
const YS = T.slots.map((slot) => slot.y);
const ROTATIONS = T.slots.map((slot) => slot.rotate);
const SCALES = T.slots.map((slot) => slot.scale);

/** Bundled stock pictures; credits beside each file. Friends in front (the user). */
const PHOTOS = [
  require('@/assets/images/landing/friends.jpg'),
  require('@/assets/images/landing/mountains.jpg'),
  require('@/assets/images/covers/cover-2.jpg'),
];

type LookStackProps = {
  look: FilmLook;
  /** Goes up by one with every choice; each step sends the front print back. */
  turn: number;
  /** The room the stack has. */
  width: number;
  height: number;
};

export function LookStack({ look, turn, width, height }: LookStackProps) {
  const reduceMotion = useReducedMotion();
  const printWidth = Math.floor(
    Math.min(width * T.print.widthShare, (height * T.print.heightShare) / T.print.aspect)
  );
  if (printWidth <= 0) return null;

  return (
    <View style={[styles.root, { width, height }]} pointerEvents="none">
      {PHOTOS.map((photo, index) => (
        <Print
          key={index}
          index={index}
          photo={photo}
          look={look}
          // With no motion the stack stays as it was first laid out.
          turn={reduceMotion ? 0 : turn}
          width={printWidth}
        />
      ))}
    </View>
  );
}

type PrintProps = {
  index: number;
  photo: number;
  look: FilmLook;
  turn: number;
  width: number;
};

function Print({ index, photo, look, turn, width }: PrintProps) {
  /** Where this print is headed. A turn moves every print one slot forward; the front one wraps to the back. */
  const target = (((index - turn) % COUNT) + COUNT) % COUNT;
  const slot = useSharedValue(target);

  useEffect(() => {
    slot.value = withDelay(
      target * T.staggerMs,
      withSpring(target, { ...T.spring, reduceMotion: ReduceMotion.Never })
    );
  }, [target, slot]);

  const placed = usePlacement(slot, width);

  return (
    <Animated.View style={[styles.print, { width, height: width * T.print.aspect }, placed]}>
      <View style={styles.clip}>
        <LookPreview look={look} source={photo} />
      </View>
    </Animated.View>
  );
}

function usePlacement(slot: SharedValue<number>, width: number) {
  return useAnimatedStyle(
    () => ({
      // The stacking order follows the slot, so a print going back passes behind.
      zIndex: COUNT - Math.round(Math.min(COUNT - 1, Math.max(0, slot.value))),
      transform: [
        { translateX: interpolate(slot.value, SLOTS, XS) * width },
        { translateY: interpolate(slot.value, SLOTS, YS) * width },
        { rotate: `${interpolate(slot.value, SLOTS, ROTATIONS)}deg` },
        { scale: interpolate(slot.value, SLOTS, SCALES) },
      ],
    }),
    [width]
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  print: {
    position: 'absolute',
    borderRadius: T.print.radius,
    backgroundColor: T.print.bg,
    shadowColor: T.print.shadow.color,
    shadowOpacity: T.print.shadow.opacity,
    shadowRadius: T.print.shadow.radius,
    shadowOffset: { width: 0, height: T.print.shadow.offsetY },
    elevation: 8,
  },
  // The border and the rounding are on the inner view: `overflow: hidden` on
  // the outer one would cut the shadow.
  clip: {
    flex: 1,
    borderRadius: T.print.radius,
    borderWidth: T.print.border,
    borderColor: T.print.borderColor,
    overflow: 'hidden',
  },
});
