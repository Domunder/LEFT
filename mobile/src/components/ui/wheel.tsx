/**
 * A single scrolling wheel column — one of the columns in 04's time picker.
 *
 * Built from a plain ScrollView with `snapToInterval` rather than a native picker:
 * a platform view renders nothing at all on web and in Expo Go and styles itself
 * with OS chrome, and the point of this screen is that it is drawn in the app's
 * own type and tokens.
 *
 * Rows fade, shrink and tilt with distance from the centre, so the column reads as
 * the surface of a turning cylinder the way the iOS Clock app's does. RN cannot
 * draw a real cylinder; a per-row `perspective` + `rotateX` + `scale` keyed on
 * distance is the approximation, and at five rows the seams do not show.
 *
 * All three are driven by the live scroll offset rather than by the committed
 * index, so the curve tracks the finger continuously instead of snapping a frame
 * late. The band behind the centre row is drawn by the *parent*, once across every
 * column — see time-wheel.tsx.
 *
 * A column can also be `loop`ed, which is what rolls 59 on to 00 and 23 on to 00
 * instead of stopping at the end of the list. See LOOP_TARGET_ROWS for how.
 */

import { haptic } from '@/lib/haptics';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors, Wheel as WheelToken } from '@/constants/theme';
import { Typography } from '@/constants/typography';

/** Rows of blank space above and below, so the first and last item can centre. */
const PAD_COUNT = Math.floor(WheelToken.visibleCount / 2);

/**
 * Roughly how many rows a looping column renders.
 *
 * The endless wheel is the usual trick rather than a real ring: the list is
 * stamped out several times over, and once the scroll has settled the column
 * jumps back to the middle copy, so the rows under the finger never run out. The
 * count is a balance — enough copies that no one fling reaches an end before that
 * jump happens, few enough that the column stays a cheap ScrollView.
 */
const LOOP_TARGET_ROWS = 150;

/** Copies of the list a looping column stamps out. Odd, so one copy is the middle. */
function copyCount(length: number): number {
  const wanted = Math.ceil(LOOP_TARGET_ROWS / length);
  return Math.max(3, wanted % 2 === 0 ? wanted + 1 : wanted);
}

/**
 * Only the rows near the band are mounted.
 *
 * A looping column is some 170 rows long and each row carries an animated
 * style; mounting all of them, twice, is what made 04 slow to open. Rows more
 * than two away from the centre are all but invisible anyway, so the column
 * keeps a window of `WINDOW_HALF` rows either side of where it last looked and
 * moves it once the scroll has travelled `WINDOW_SHIFT` rows. The rows are
 * placed absolutely, so the scroll content keeps its full height throughout.
 */
const WINDOW_HALF = 16;
const WINDOW_SHIFT = 6;

/**
 * How long a lifted finger may go without momentum starting before the wheel
 * is read where it stands. Only a safety net: a release that still has to
 * glide to a row reports from the end of that glide.
 */
const REST_MS = 250;

/**
 * How many rows from `from` the nearest row that can be chosen is — signed,
 * forward on a tie; a looping column may go round the end. Zero when there is
 * none, or `from` itself can be chosen.
 */
function stepToEnabled(items: readonly WheelItem[], from: number, loop: boolean): number {
  let best = 0;
  for (let i = 0; i < items.length; i += 1) {
    if (items[i].disabled) continue;
    const steps = loop ? [i - from, i - from + items.length, i - from - items.length] : [i - from];
    for (const step of steps) {
      if (step === 0) return 0;
      const closer = Math.abs(step) < Math.abs(best) || (Math.abs(step) === Math.abs(best) && step > 0);
      if (best === 0 || closer) best = step;
    }
  }
  return best;
}

/** The tick under the finger, one per row passed — the iOS clock's. */
function tick() {
  haptic.tick();
}

export type WheelItem = {
  /** Stable identity for the row. */
  key: string;
  /** What the row displays. */
  label: string;
  /** Drawn greyed; the wheel will not rest on it, it rolls on to the nearest row that can be chosen. */
  disabled?: boolean;
};

type WheelProps = {
  items: readonly WheelItem[];
  /**
   * Index of the selected row. Seeds the scroll position; a change the wheel
   * did not report itself (the owner correcting the choice) rolls it there.
   */
  index: number;
  /** Fired when the wheel settles on a new row. */
  onIndexChange: (index: number) => void;
  /**
   * Wrap past both ends — 59 → 00 → 01, 23 → 00 → 01 — instead of stopping.
   * Wrong for a short list like AM/PM, which has no cylinder to turn.
   */
  loop?: boolean;
  /** Spoken name for the column, e.g. "Hour". */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Wheel({
  items,
  index,
  onIndexChange,
  loop = false,
  accessibilityLabel,
  style,
}: WheelProps) {
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const copies = loop ? copyCount(items.length) : 1;
  // Where the middle copy starts. Every settle returns here, so there is always
  // the same long run of rows left in both directions.
  const middleStart = Math.floor(copies / 2) * items.length;

  const rows = useMemo(
    () =>
      Array.from({ length: copies }, (_, copy) =>
        items.map((item) => ({
          key: `${item.key}#${copy}`,
          label: item.label,
          disabled: item.disabled === true,
        }))
      ).flat(),
    [items, copies]
  );

  const initialRow = middleStart + index;
  const initialOffset = initialRow * WheelToken.itemHeight;
  const offset = useSharedValue(initialOffset);

  /*
    The rows the windows are centred on. Usually one; two for the moment a
    looping column jumps back to its middle copy, when the rows it is leaving
    and the rows it is landing on both have to exist.
  */
  const [anchors, setAnchors] = useState<number[]>([initialRow]);
  const anchorRow = useSharedValue(initialRow);
  /** The row a jump back to the middle copy is headed for; -1 when none is under way. */
  const jumpRow = useSharedValue(-1);

  const count = items.length;
  const lastRow = rows.length - 1;
  /** One turn of a looping column, in points. Zero when it does not loop. */
  const period = loop ? count * WheelToken.itemHeight : 0;

  useAnimatedReaction(
    () => Math.min(Math.max(Math.round(offset.value / WheelToken.itemHeight), 0), lastRow),
    (row, previous) => {
      // A tick for every row passed. The jump back to the middle copy moves by
      // whole turns, which is no row passed at all.
      if (previous !== null && (row - previous) % count !== 0) scheduleOnRN(tick);
      if (Math.abs(row - anchorRow.value) < WINDOW_SHIFT) return;
      anchorRow.value = row;
      scheduleOnRN(setAnchors, [row]);
    }
  );

  const mounted = useMemo(() => {
    const positions = new Set<number>();
    for (const anchor of anchors) {
      const from = Math.max(anchor - WINDOW_HALF, 0);
      const to = Math.min(anchor + WINDOW_HALF, rows.length - 1);
      for (let i = from; i <= to; i += 1) positions.add(i);
    }
    return [...positions].sort((a, b) => a - b);
  }, [anchors, rows.length]);

  /** A jump waiting for its landing rows to be mounted. */
  const pendingJump = useRef<number | null>(null);

  useLayoutEffect(() => {
    const target = pendingJump.current;
    if (target === null) return;
    pendingJump.current = null;
    offset.value = target;
    scrollRef.current?.scrollTo({ y: target, animated: false });
  }, [anchors, offset, scrollRef]);
  // The last index we reported, so a settle on the same row reports nothing.
  const lastReported = useRef(index);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      /*
        Around a jump, scroll events from where the column *was* can still
        arrive after it has moved. Taking one would send the window of mounted
        rows back there and leave the column empty (seen on a device,
        2026-11-28: the numbers vanished for a moment as the wheel locked in).
        So until an event from the landing place comes in, the others are stale.
      */
      if (jumpRow.value >= 0) {
        if (Math.abs(y / WheelToken.itemHeight - jumpRow.value) > 1) return;
        jumpRow.value = -1;
      }
      offset.value = y;
    },
  });

  // The owner moved the choice (a time corrected to the earliest allowed one).
  useEffect(() => {
    if (index === lastReported.current) return;
    lastReported.current = index;
    const row = Math.min(Math.max(Math.round(offset.value / WheelToken.itemHeight), 0), lastRow);
    const current = ((row % count) + count) % count;
    scrollRef.current?.scrollTo({
      y: (row + index - current) * WheelToken.itemHeight,
      animated: true,
    });
  }, [index, count, lastRow, offset, scrollRef]);

  /** Waiting to see whether a lifted finger is followed by momentum. */
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearRest() {
    if (rest.current !== null) clearTimeout(rest.current);
    rest.current = null;
  }

  useEffect(() => clearRest, []);

  /**
   * The finger lifted. Only a wheel standing still on a row has settled; one
   * still moving, or gliding to its row, settles when that ends. Settling here
   * regardless used to jump a wheel back to its middle copy mid-glide.
   */
  function endDrag(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const y = event.nativeEvent.contentOffset.y;
    const speed = event.nativeEvent.velocity?.y ?? 0;
    const rows = y / WheelToken.itemHeight;
    const onRow = Math.abs(rows - Math.round(rows)) < 0.01;
    clearRest();
    if (speed === 0 && onRow) {
      settle(y);
      return;
    }
    rest.current = setTimeout(() => settle(offset.value), REST_MS);
  }

  function endMomentum(event: NativeSyntheticEvent<NativeScrollEvent>) {
    clearRest();
    settle(event.nativeEvent.contentOffset.y);
  }

  function settle(y: number) {
    const row = Math.round(y / WheelToken.itemHeight);
    const clamped = Math.min(Math.max(row, 0), rows.length - 1);
    // Which item of the real list that row is a copy of.
    const selected = ((clamped % items.length) + items.length) % items.length;

    // Not a row to rest on: roll on to the nearest one that is. The end of that
    // roll settles again, and recentres then.
    if (items[selected]?.disabled) {
      const step = stepToEnabled(items, selected, loop);
      if (step !== 0) {
        const next = (((selected + step) % count) + count) % count;
        scrollRef.current?.scrollTo({
          y: (clamped + step) * WheelToken.itemHeight,
          animated: true,
        });
        if (next !== lastReported.current) {
          lastReported.current = next;
          onIndexChange(next);
        }
        return;
      }
    }

    if (loop) recentre(selected, clamped);

    if (selected === lastReported.current) return;
    lastReported.current = selected;
    onIndexChange(selected);
  }

  /**
   * Put the settled row back on the middle copy, without animating.
   *
   * Every copy is identical, so the jump is invisible: the row under the band
   * reads the same before and after — and is *drawn* the same, because a row's
   * curve is measured against the scroll offset modulo one turn (see WheelRow).
   * The landing rows therefore already look right before the column arrives.
   */
  function recentre(selected: number, row: number) {
    const targetRow = middleStart + selected;
    if (row === targetRow) return;
    // Mount the landing rows first; the layout effect above jumps once they exist.
    pendingJump.current = targetRow * WheelToken.itemHeight;
    jumpRow.value = targetRow;
    anchorRow.value = targetRow;
    setAnchors([row, targetRow]);
  }

  return (
    <View style={[styles.column, style]}>
      <Animated.ScrollView
        ref={scrollRef}
        // contentOffset rather than scrollTo-on-mount: this positions the wheel
        // before first paint, so it never flashes at the top and slides down.
        contentOffset={{ x: 0, y: initialOffset }}
        showsVerticalScrollIndicator={false}
        snapToInterval={WheelToken.itemHeight}
        decelerationRate="fast"
        // Both are needed for full coverage: momentum-end fires after a fling or
        // a glide to the nearest row, drag-end after a release already on a row.
        onMomentumScrollBegin={clearRest}
        onMomentumScrollEnd={endMomentum}
        onScrollBeginDrag={clearRest}
        onScrollEndDrag={endDrag}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        accessibilityLabel={accessibilityLabel}
        contentContainerStyle={styles.content}>
        <View style={{ height: rows.length * WheelToken.itemHeight }}>
          {mounted.map((i) => (
            <WheelRow
              key={rows[i].key}
              label={rows[i].label}
              disabled={rows[i].disabled}
              position={i}
              offset={offset}
              period={period}
            />
          ))}
        </View>
      </Animated.ScrollView>
    </View>
  );
}

type WheelRowProps = {
  label: string;
  disabled: boolean;
  position: number;
  offset: ReturnType<typeof useSharedValue<number>>;
  /** One turn of a looping column in points; 0 for a column with two ends. */
  period: number;
};

/** Memoised: moving the window mounts the new rows without redrawing the rest. */
const WheelRow = memo(function WheelRow({
  label,
  disabled,
  position,
  offset,
  period,
}: WheelRowProps) {
  const animated = useAnimatedStyle(() => {
    const centre = position * WheelToken.itemHeight;
    let delta = offset.value - centre;
    // On a looping column, the distance to the nearest copy of this row: every
    // copy is drawn alike, so a jump between copies changes nothing on screen.
    if (period > 0) {
      delta = ((delta % period) + period) % period;
      if (delta > period / 2) delta -= period;
    }
    // Signed: positive means this row has passed above the centre of the window,
    // which is the half of the cylinder whose top edge leans away from the eye.
    const signed = delta / WheelToken.itemHeight;
    const distance = Math.abs(signed);

    const degrees = Math.max(
      -WheelToken.maxDegrees,
      Math.min(WheelToken.maxDegrees, signed * WheelToken.degreesPerRow)
    );

    return {
      opacity: interpolate(distance, [0, 1, 2], [...WheelToken.fade], Extrapolation.CLAMP),
      transform: [
        { perspective: WheelToken.perspective },
        { rotateX: `${degrees}deg` },
        { scale: interpolate(distance, [0, 1, 2], [...WheelToken.scale], Extrapolation.CLAMP) },
      ],
    };
  }, [position, period]);

  return (
    <Animated.View
      style={[styles.row, { top: position * WheelToken.itemHeight }, animated]}>
      <Text style={[styles.label, disabled && styles.labelDisabled]} numberOfLines={1}>
        {label}
      </Text>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  column: {
    height: WheelToken.itemHeight * WheelToken.visibleCount,
    width: WheelToken.columnWidth,
  },
  content: {
    paddingVertical: WheelToken.itemHeight * PAD_COUNT,
  },
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: WheelToken.itemHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...Typography.wheel,
    color: Colors.text,
  },
  labelDisabled: {
    color: WheelToken.disabledColor,
  },
});
