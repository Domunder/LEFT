/**
 * 10's viewfinder — the people who joined, as a field of bubbles that can be
 * moved around under the finger, the way the Apple Watch lays out its apps
 * (2026-11-28, the user: "still very centered … like on the apple watch where
 * you can move around and the names just appear out of nowhere").
 *
 * The bubbles sit on a honeycomb, **packed densely** (the user, the same
 * day: no empty places where nobody joined): the host is in the middle, and
 * everyone else takes a free cell of the innermost ring that still has one —
 * which cell of that ring is random, drawn from the member's id, so people
 * do not fill it clockwise. Made in joining order, so nobody moves when
 * someone else arrives. **The whole field fits the frame**: the cells shrink
 * as rings are added.
 *
 * **Two fingers zoom into the field, one moves it.** Unzoomed it only gives a
 * little; zoomed in, it can be moved as far as the zoom reaches, and it
 * settles back inside its limits on release. A bubble is largest in the
 * middle of the frame and a little smaller towards its edges. A new bubble
 * plops in with a little bounce. A tap on one shows whose it is for a moment.
 *
 * While the host is alone, rings pulse out of their bubble: waiting, not
 * broken. Reduced motion: no pulse, bubbles fade in.
 */

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDecay,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { Colors, MemberBubbles as T } from '@/constants/theme';
import { FontFamily, Typography } from '@/constants/typography';
import { initialsFor } from '@/lib/events';

export type BubbleMember = { id: string; name: string };

type MemberBubblesProps = {
  members: BubbleMember[];
  /** Who was there when the list first arrived: they do not plop in. */
  seed: ReadonlySet<string>;
};

type Cell = { x: number; y: number };

/** The cells of one ring of the honeycomb, in units of the cell distance. */
function ringCells(ring: number): Cell[] {
  const out: Cell[] = [];
  for (let q = -ring; q <= ring; q += 1) {
    for (let r = Math.max(-ring, -q - ring); r <= Math.min(ring, -q + ring); r += 1) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) !== ring) continue;
      out.push({ x: q + r / 2, y: (r * Math.sqrt(3)) / 2 });
    }
  }
  return out;
}

/** A number from an id: the same id always gives the same one. */
function hash(text: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

/**
 * Where everyone sits, and how many rings that takes. In joining order, each
 * takes a random free cell of the innermost ring that has one — so the field
 * has no holes and earlier guests never move.
 */
function seat(ids: string[]): { seats: Cell[]; rings: number } {
  let ring = 1;
  let free = ringCells(ring);
  const seats = ids.map((id, index) => {
    if (index === 0) return { x: 0, y: 0 };
    if (free.length === 0) {
      ring += 1;
      free = ringCells(ring);
    }
    return free.splice(Math.floor(hash(id, ring) * free.length), 1)[0];
  });
  return { seats, rings: ids.length > 1 ? ring : 1 };
}

export function MemberBubbles({ members, seed }: MemberBubblesProps) {
  const reduceMotion = useReducedMotion();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const alone = members.length <= 1;

  const key = members.map((member) => member.id).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the ids
  const { seats, rings } = useMemo(() => seat(members.map((member) => member.id)), [key]);

  /** The bubble that was tapped: its name shows for a moment. */
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), T.label.ms);
    return () => clearTimeout(timer);
  }, [shown]);

  // --- moving the field ---
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  /*
    The distance between cells: the whole field — every ring, both ways, plus
    the bubbles at its rim — fits the frame's smaller side, up to a ceiling.
  */
  const side = Math.min(box.width, box.height);
  const step = side > 0 ? Math.min(T.step, side / (2 * rings + 1)) : 0;
  const size = Math.round(step * T.fill);
  /** Two fingers zoom into the field. */
  const zoom = useSharedValue(1);
  const startZoom = useSharedValue(1);
  /** The field's radius: zoomed in, it can be moved that much further. */
  const radius = rings * step;
  const wiggle = T.wiggle;
  /** Where a bubble has shrunk to its smallest: a little past the frame's edge. */
  const reach = (Math.min(box.width, box.height) / 2) * T.reach;

  const pan = Gesture.Pan()
    .enabled(!alone)
    .onStart(() => {
      startX.value = panX.value;
      startY.value = panY.value;
    })
    .onUpdate((e) => {
      const limit = wiggle + (zoom.value - 1) * radius;
      const x = startX.value + e.translationX;
      const y = startY.value + e.translationY;
      // Past the edge the field only gives a little.
      panX.value = Math.abs(x) > limit ? Math.sign(x) * (limit + (Math.abs(x) - limit) * T.resist) : x;
      panY.value = Math.abs(y) > limit ? Math.sign(y) * (limit + (Math.abs(y) - limit) * T.resist) : y;
    })
    .onEnd((e) => {
      const limit = wiggle + (zoom.value - 1) * radius;
      panX.value = withDecay({ velocity: e.velocityX, clamp: [-limit, limit], rubberBandEffect: true });
      panY.value = withDecay({ velocity: e.velocityY, clamp: [-limit, limit], rubberBandEffect: true });
    });

  const pinch = Gesture.Pinch()
    .enabled(!alone)
    .onStart(() => {
      startZoom.value = zoom.value;
    })
    .onUpdate((e) => {
      const next = startZoom.value * e.scale;
      // Past either end it only gives a little.
      zoom.value =
        next < 1
          ? 1 - (1 - next) * T.resist
          : next > T.maxZoom
            ? T.maxZoom + (next - T.maxZoom) * T.resist
            : next;
    })
    .onEnd(() => {
      const settled = Math.min(T.maxZoom, Math.max(1, zoom.value));
      zoom.value = withSpring(settled);
      // Zoomed back out: the field returns to within what it may be moved.
      const limit = wiggle + (settled - 1) * radius;
      panX.value = withSpring(Math.min(limit, Math.max(-limit, panX.value)));
      panY.value = withSpring(Math.min(limit, Math.max(-limit, panY.value)));
    });

  const gesture = Gesture.Simultaneous(pan, pinch);

  // Back to the middle when the group is one person again.
  useEffect(() => {
    if (!alone) return;
    panX.value = reduceMotion ? 0 : withSpring(0);
    panY.value = reduceMotion ? 0 : withSpring(0);
    zoom.value = reduceMotion ? 1 : withSpring(1);
  }, [alone, panX, panY, zoom, reduceMotion]);

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.root}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setBox({ width, height });
        }}>
        {step > 0 ? (
          <>
            {alone ? (
              <>
                <Ping size={size} delay={0} />
                <Ping size={size} delay={T.ping.ms / 2} />
              </>
            ) : null}
            {members.map((member, index) => {
              const cell = seats[index] ?? { x: 0, y: 0 };
              return (
                <Bubble
                  key={member.id}
                  name={member.name}
                  size={size}
                  x={cell.x * step}
                  y={cell.y * step}
                  panX={panX}
                  panY={panY}
                  zoom={zoom}
                  reach={reach}
                  arriving={!seed.has(member.id)}
                  labelled={shown === member.id}
                  onPress={() => setShown((current) => (current === member.id ? null : member.id))}
                />
              );
            })}
          </>
        ) : null}
      </View>
    </GestureDetector>
  );
}

type BubbleProps = {
  name: string;
  size: number;
  /** The bubble's place in the field, from its middle. */
  x: number;
  y: number;
  panX: SharedValue<number>;
  panY: SharedValue<number>;
  zoom: SharedValue<number>;
  reach: number;
  arriving: boolean;
  /** Tapped: the full name stands over the bubble. */
  labelled: boolean;
  onPress: () => void;
};

function Bubble({ name, size, x, y, panX, panY, zoom, reach, arriving, labelled, onPress }: BubbleProps) {
  const reduceMotion = useReducedMotion();
  // Read on mount only: a bubble arrives once.
  const grown = useSharedValue(arriving ? 0 : 1);

  useEffect(() => {
    if (!arriving) return;
    grown.value = reduceMotion ? withTiming(1, { duration: T.fadeMs }) : withSpring(1, T.plop);
  }, [arriving, grown, reduceMotion]);

  const style = useAnimatedStyle(() => {
    const left = x * zoom.value + panX.value;
    const top = y * zoom.value + panY.value;
    // Largest in the middle of the frame, smaller towards its edges.
    const away = reach > 0 ? Math.min(1, Math.sqrt(left * left + top * top) / reach) : 0;
    const lens = 1 - (1 - T.edgeScale) * away * away;
    return {
      opacity: Math.min(1, grown.value * 2) * (1 - (1 - T.edgeOpacity) * away),
      transform: [
        { translateX: left },
        { translateY: top },
        { scale: lens * zoom.value * (reduceMotion ? 1 : grown.value) },
      ],
    };
  }, [x, y, reach, reduceMotion]);

  return (
    <Animated.View style={[styles.slot, labelled && styles.slotOnTop, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={name}
        hitSlop={T.hitSlop}
        onPress={onPress}
        style={[styles.bubble, { width: size, height: size, borderRadius: size / 2 }]}>
        {size >= T.initialsFrom ? (
          <Text style={[styles.initials, { fontSize: Math.round(size * T.initialsShare) }]}>
            {initialsFor(name)}
          </Text>
        ) : null}
      </Pressable>
      {labelled ? (
        <View style={[styles.label, { bottom: size / 2 + T.label.gap }]} pointerEvents="none">
          <Text style={styles.labelText} numberOfLines={1}>
            {name}
          </Text>
        </View>
      ) : null}
    </Animated.View>
  );
}

/** One ring leaving the lone host's bubble and fading, over and over. */
function Ping({ size, delay }: { size: number; delay: number }) {
  const reduceMotion = useReducedMotion();
  const out = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) return;
    out.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: T.ping.ms, easing: Easing.out(Easing.quad) }), -1, false)
    );
  }, [delay, out, reduceMotion]);

  const style = useAnimatedStyle(() => ({
    opacity: (1 - out.value) * T.ping.opacity,
    transform: [{ scale: 1 + out.value * (T.ping.reach - 1) }],
  }));

  if (reduceMotion) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.ping, { width: size, height: size, borderRadius: size / 2 }, style]}
    />
  );
}

const styles = StyleSheet.create({
  // The window onto the field: what is moved out of it is cut off.
  root: {
    alignSelf: 'stretch',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  // A zero-size anchor at the centre; the bubble is drawn around it.
  slot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: 0,
    height: 0,
  },
  slotOnTop: {
    zIndex: 1,
  },
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.bg,
    borderWidth: 1,
    borderColor: T.border,
  },
  initials: {
    fontFamily: FontFamily.semibold,
    color: Colors.text,
  },
  // Centred over the bubble: wider than the zero-size slot, so it is placed
  // by a fixed width and half of it to the left.
  label: {
    position: 'absolute',
    width: T.label.width,
    left: -T.label.width / 2,
    alignItems: 'center',
  },
  labelText: {
    ...Typography.metaMd,
    color: T.label.text,
    backgroundColor: T.label.bg,
    paddingHorizontal: T.label.paddingX,
    paddingVertical: T.label.paddingY,
    borderRadius: T.label.radius,
    overflow: 'hidden',
  },
  ping: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: T.ping.color,
  },
});
