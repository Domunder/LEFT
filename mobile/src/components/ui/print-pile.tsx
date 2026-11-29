/**
 * A developed moment as a pile of prints on the table (2026-11-29, the user,
 * from a mock; it replaces the rows with their small stacks).
 *
 * Up to three prints lie on each other, each a little askew, with the name
 * and one line under them. **The pile can be handled:** a flick sideways
 * sends the top print away and under the others — 1:1 with the finger, the
 * release decides by distance or speed, anything less settles back — and a
 * tap opens the album. **For a short while after the screen appears** a pile
 * deals its top print to the back by itself, a few times, each pile at its
 * own moment — enough to show that it can be handled — and then lies still
 * (the user, 2026-11-29: it must not keep moving forever).
 *
 * The prints arrive from below on a spring when the pile first shows. Reduced
 * motion: no dealing, no arriving, and a flick changes the order at once.
 *
 * Gesture state lives in shared values (one set per print, three at most); the
 * order is React state, because it decides which print is drawn on top.
 */

import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Glass } from './glass';
import { SmoothEdges } from './smooth-edges';
import { PressScale } from './press-scale';
import { Colors, Table } from '@/constants/theme';
import { FontFamily, Typography } from '@/constants/typography';
import { haptic } from '@/lib/haptics';

const T = Table.pile;
const MAX_PRINTS = T.slots.length;

type PrintPileProps = {
  /** The room the pile has: half the screen's content width. */
  width: number;
  /** The album's first photos — URLs, or bundled pictures. Empty: blank prints. */
  photos: readonly (string | number)[];
  title: string;
  /** "October · 142 photos". */
  meta: string;
  accessibilityLabel: string;
  /** A small tag on the pile: "Sample". */
  badge?: string;
  /** Its place on the table: piles arrive and deal one after the other. */
  index: number;
  onPress: () => void;
  onLongPress?: () => void;
};

type Motion = {
  x: SharedValue<number>;
  y: SharedValue<number>;
  rotate: SharedValue<number>;
  shown: SharedValue<number>;
};

export function PrintPile({
  width,
  photos,
  title,
  meta,
  accessibilityLabel,
  badge,
  index,
  onPress,
  onLongPress,
}: PrintPileProps) {
  const reduceMotion = useReducedMotion();
  const focused = useIsFocused();

  // A pile is never empty: without photos it is two blank prints.
  const count = Math.min(MAX_PRINTS, Math.max(photos.length, T.blankPrints));
  /** `order[slot]` is the print lying there; slot 0 is the top. */
  const [order, setOrder] = useState<number[]>(() => Array.from({ length: count }, (_, i) => i));
  if (order.length !== count) setOrder(Array.from({ length: count }, (_, i) => i));

  const printWidth = Math.round(width * T.print.widthShare);
  const printHeight = Math.round(printWidth * T.print.aspect);

  // Three sets, always: hooks cannot follow the number of prints.
  const a = useMotion();
  const b = useMotion();
  const c = useMotion();
  const motions = [a, b, c];

  /** Whether a finger or a deal is moving the top print right now. */
  const busy = useSharedValue(false);

  // Each print goes to the slot the order gives it — from wherever it is.
  useEffect(() => {
    order.forEach((print, slot) => {
      const to = T.slots[slot];
      const m = motions[print];
      if (reduceMotion) {
        m.x.value = to.x;
        m.y.value = to.y;
        m.rotate.value = to.rotate;
        m.shown.value = 1;
        return;
      }
      // Still on its way in: only the first run has prints that are not shown.
      const delay = m.shown.value === 0 ? index * T.arrive.staggerMs + slot * T.arrive.perPrintMs : 0;
      if (m.shown.value === 0) m.y.value = to.y + T.arrive.fromY;
      m.x.value = withDelay(delay, withSpring(to.x, T.spring));
      m.y.value = withDelay(delay, withSpring(to.y, T.spring));
      m.rotate.value = withDelay(delay, withSpring(to.rotate, T.spring));
      m.shown.value = withDelay(delay, withTiming(1, { duration: T.arrive.fadeMs }));
    });
    // The shared values are stable; only the order and the motion setting matter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, reduceMotion]);

  const cycle = () => {
    busy.value = false;
    setOrder((current) => (current.length > 1 ? [...current.slice(1), current[0]] : current));
  };

  const top = motions[order[0]];
  const canDeal = count > 1;

  // How often it has dealt by itself since the screen last appeared.
  const dealt = useRef(0);
  useEffect(() => {
    if (focused) dealt.current = 0;
  }, [focused]);

  // Left alone, the pile deals its top print to the back — a few times, then rests.
  useEffect(() => {
    if (reduceMotion || !focused || !canDeal || dealt.current >= T.deal.times) return;
    const id = setInterval(
      () => {
        if (busy.value) return;
        busy.value = true;
        dealt.current += 1;
        top.rotate.value = withTiming(T.slots[0].rotate + T.flick.tilt * printWidth, {
          duration: T.flick.outMs * T.deal.slower,
        });
        top.x.value = withTiming(
          printWidth * T.flick.out,
          { duration: T.flick.outMs * T.deal.slower },
          (finished) => {
            if (finished) scheduleOnRN(cycle);
            else busy.value = false;
          }
        );
      },
      T.deal.everyMs + index * T.deal.staggerMs
    );
    return () => clearInterval(id);
    // `top` changes with the order, which restarts the timer: the pause after
    // a flick is a full one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, reduceMotion, focused, canDeal, printWidth, index]);

  const flicked = () => {
    haptic.select();
    cycle();
  };

  const pan = Gesture.Pan()
    .enabled(canDeal)
    .activeOffsetX([-T.flick.activate, T.flick.activate])
    .failOffsetY([-T.flick.failY, T.flick.failY])
    .onStart(() => {
      busy.value = true;
    })
    .onUpdate((e) => {
      top.x.value = T.slots[0].x + e.translationX;
      top.y.value = T.slots[0].y + e.translationY * T.flick.lift;
      top.rotate.value = T.slots[0].rotate + e.translationX * T.flick.tilt;
    })
    .onEnd((e) => {
      const far = Math.abs(e.translationX) > printWidth * T.flick.distance;
      const fast = Math.abs(e.velocityX) > T.flick.velocity;
      if (!(far || fast)) {
        top.x.value = withSpring(T.slots[0].x, T.spring);
        top.y.value = withSpring(T.slots[0].y, T.spring);
        top.rotate.value = withSpring(T.slots[0].rotate, T.spring);
        busy.value = false;
        return;
      }
      if (reduceMotion) {
        scheduleOnRN(flicked);
        return;
      }
      const side = e.translationX < 0 ? -1 : 1;
      top.x.value = withTiming(side * printWidth * T.flick.out, { duration: T.flick.outMs }, (finished) => {
        if (finished) scheduleOnRN(flicked);
        else busy.value = false;
      });
    });

  const tap = Gesture.Tap().onEnd((_e, success) => {
    if (success) scheduleOnRN(onPress);
  });
  const hold = Gesture.LongPress()
    .enabled(!!onLongPress)
    .onStart(() => {
      if (onLongPress) scheduleOnRN(onLongPress);
    });
  const gesture = Gesture.Race(pan, Gesture.Exclusive(hold, tap));

  return (
    <View
      style={{ width }}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityActions={[{ name: 'activate' }, { name: 'longpress' }]}
      onAccessibilityAction={(e) =>
        e.nativeEvent.actionName === 'longpress' ? onLongPress?.() : onPress()
      }>
      <GestureDetector gesture={gesture}>
        <View style={[styles.pile, { height: printHeight + T.room }]}>
          {Array.from({ length: count }, (_, print) => (
            <Print
              key={print}
              motion={motions[print]}
              source={photos[print]}
              width={printWidth}
              height={printHeight}
              // The top print is drawn last.
              zIndex={count - order.indexOf(print)}
            />
          ))}
          {badge ? (
            <Glass radius={T.badge.height / 2} style={styles.badge}>
              <Text style={styles.badgeLabel}>{badge}</Text>
            </Glass>
          ) : null}
        </View>
      </GestureDetector>

      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {meta}
      </Text>
    </View>
  );
}

type NewPileProps = {
  width: number;
  title: string;
  /** Under the title, where a pile has its date and count. */
  meta: string;
  onPress: () => void;
};

/**
 * The empty place on the table, after the last pile: a dashed outline of a
 * print with a plus, which starts a new moment (the user, 2026-11-29).
 */
export function NewPile({ width, title, meta, onPress }: NewPileProps) {
  const printWidth = Math.round(width * T.print.widthShare);
  const printHeight = Math.round(printWidth * T.print.aspect);

  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={title}
      scale={T.fresh.pressScale}
      onPress={onPress}
      style={{ width }}>
      <View style={[styles.pile, { height: printHeight + T.room }]}>
        <View style={[styles.fresh, { width: printWidth, height: printHeight }]}>
          <Feather name="plus" size={T.fresh.icon} color={Colors.textMuted} />
        </View>
      </View>
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {meta}
      </Text>
    </PressScale>
  );
}

function useMotion(): Motion {
  return {
    x: useSharedValue(0),
    y: useSharedValue(0),
    rotate: useSharedValue(0),
    shown: useSharedValue(0),
  };
}

type PrintProps = {
  motion: Motion;
  source: string | number | undefined;
  width: number;
  height: number;
  zIndex: number;
};

function Print({ motion, source, width, height, zIndex }: PrintProps) {
  const style = useAnimatedStyle(() => ({
    opacity: motion.shown.value,
    transform: [
      { translateX: motion.x.value },
      { translateY: motion.y.value },
      { rotate: `${motion.rotate.value}deg` },
    ],
  }));

  return (
    <Animated.View style={[styles.print, { width, height, zIndex }, style]}>
      {/* Smooth edges at an angle: the paper is drawn inside the bitmap. */}
      <SmoothEdges fill>
        <View style={styles.paper}>
          {source !== undefined ? (
            <Image
              source={typeof source === 'number' ? source : { uri: source }}
              style={styles.picture}
              contentFit="cover"
              transition={T.print.fadeMs}
            />
          ) : null}
        </View>
      </SmoothEdges>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  print: {
    position: 'absolute',
  },
  paper: {
    flex: 1,
    borderRadius: T.print.radius,
    borderWidth: T.print.border,
    borderColor: T.print.borderColor,
    backgroundColor: T.print.bg,
    overflow: 'hidden',
  },
  picture: {
    flex: 1,
  },
  // Over the prints' upper right corner, above all of them.
  badge: {
    position: 'absolute',
    top: T.badge.top,
    right: T.badge.right,
    zIndex: MAX_PRINTS + 1,
    height: T.badge.height,
    paddingHorizontal: T.badge.paddingX,
    justifyContent: 'center',
  },
  badgeLabel: {
    ...Typography.metaMd,
    color: Colors.text,
  },
  fresh: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: T.print.radius,
    borderWidth: T.fresh.border,
    borderStyle: 'dashed',
    borderColor: T.fresh.color,
    transform: [{ rotate: `${T.fresh.rotate}deg` }],
  },
  title: {
    fontFamily: FontFamily.display,
    fontSize: T.titleSize,
    color: Colors.text,
    textAlign: 'center',
    marginTop: T.titleTop,
  },
  meta: {
    ...Typography.metaMd,
    color: Colors.textFaint,
    textAlign: 'center',
    marginTop: T.metaTop,
  },
});
