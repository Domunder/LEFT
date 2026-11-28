/**
 * 04's calendar — one month at a time, a title with arrows, a row of weekday
 * names and six weeks of days, on which a first and a last day are picked.
 *
 * **It pages sideways under the finger** as well as by its arrows: the grid
 * follows a horizontal drag 1:1, a drag far or fast enough turns the page (the
 * old month leaves, the new one arrives from the other side on a spring), and
 * anything less settles back. At either end of the range it only gives a
 * little. Reduced motion: the month simply changes.
 *
 * Days before today and past the range cannot be picked; days of the
 * neighbouring months are drawn dimmed and do nothing. Only the weeks the
 * month has a day in are drawn (`monthWeeks`), so the grid is four to six
 * rows tall. The week starts where the phone's language says it does.
 */

import { Feather } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Colors, EndCalendar as T, Springs } from '@/constants/theme';
import { FontFamily } from '@/constants/typography';
import { locale, t } from '@/i18n';
import {
  addMonths,
  formatMonthTitle,
  isSameDay,
  isSameMonth,
  lastSelectableDay,
  monthWeeks,
  startOfMonth,
  weekdayLabels,
} from '@/lib/event-end';
import { haptic } from '@/lib/haptics';

type MonthCalendarProps = {
  /** The first and the last day, if chosen. Only their calendar days are read. */
  start: Date | null;
  end: Date | null;
  /** Called with midnight of the tapped day; the owner decides what it means. */
  onPick: (day: Date) => void;
};

export function MonthCalendar({ start, end, onPick }: MonthCalendarProps) {
  const reduceMotion = useReducedMotion();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayTime = today.getTime();

  const [month, setMonth] = useState(() => startOfMonth(start ?? today));
  const monthTime = month.getTime();
  const tag = locale();

  const { days, labels, last, spoken } = useMemo(
    () => ({
      days: monthWeeks(new Date(monthTime)),
      labels: weekdayLabels(),
      last: lastSelectableDay(new Date(todayTime)),
      // Built once per language: constructing a formatter is the slow part.
      spoken: new Intl.DateTimeFormat(tag, { weekday: 'long', day: 'numeric', month: 'long' }),
    }),
    [monthTime, todayTime, tag]
  );

  const canGoBack = !isSameMonth(month, today);
  const canGoForward = !isSameMonth(month, last);

  // --- paging ---
  const width = useSharedValue(0);
  /** The grid's sideways offset: the finger's, then the page turn's. */
  const offset = useSharedValue(0);

  /** The new month, arriving from the side the old one did not leave by. */
  function turn(delta: number) {
    haptic.select();
    setMonth((current) => addMonths(current, delta));
    if (reduceMotion) {
      offset.value = 0;
      return;
    }
    offset.value = delta * width.value;
    offset.value = withSpring(0, Springs.settle);
  }

  /** From an arrow: the old month leaves first, as it does after a drag. */
  function page(delta: number) {
    if (reduceMotion || width.value === 0) {
      turn(delta);
      return;
    }
    offset.value = withTiming(-delta * width.value, { duration: T.swipe.outMs }, (finished) => {
      if (finished) scheduleOnRN(turn, delta);
    });
  }

  const pan = Gesture.Pan()
    .activeOffsetX([-T.swipe.activate, T.swipe.activate])
    .failOffsetY([-T.swipe.failY, T.swipe.failY])
    .onUpdate((e) => {
      const blocked = e.translationX > 0 ? !canGoBack : !canGoForward;
      offset.value = blocked ? e.translationX * T.swipe.resist : e.translationX;
    })
    .onEnd((e) => {
      const delta = e.translationX < 0 ? 1 : -1;
      const blocked = delta === 1 ? !canGoForward : !canGoBack;
      const far = Math.abs(e.translationX) > width.value * T.swipe.distance;
      const fast = Math.abs(e.velocityX) > T.swipe.velocity;
      if (blocked || !(far || fast)) {
        offset.value = withSpring(0, Springs.settle);
        return;
      }
      offset.value = withTiming(-delta * width.value, { duration: T.swipe.outMs }, (finished) => {
        if (finished) scheduleOnRN(turn, delta);
      });
    });

  const sliding = useAnimatedStyle(() => {
    const travelled = width.value > 0 ? Math.min(1, Math.abs(offset.value) / width.value) : 0;
    return { transform: [{ translateX: offset.value }], opacity: 1 - travelled };
  });

  // --- the range ---
  const startTime = start ? dayTime(start) : null;
  const endTime = end ? dayTime(end) : null;
  const isRange = startTime !== null && endTime !== null && endTime > startTime;

  return (
    <View>
      <View style={styles.title}>
        <Arrow
          icon="chevron-left"
          label={t('onboarding.endingPrevMonth')}
          disabled={!canGoBack}
          onPress={() => page(-1)}
        />
        <Text style={styles.titleText} accessibilityRole="header">
          {formatMonthTitle(month)}
        </Text>
        <Arrow
          icon="chevron-right"
          label={t('onboarding.endingNextMonth')}
          disabled={!canGoForward}
          onPress={() => page(1)}
        />
      </View>

      <View
        style={styles.row}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        {labels.map((label, i) => (
          <Text key={i} style={styles.weekday}>
            {label}
          </Text>
        ))}
      </View>

      <GestureDetector gesture={pan}>
        <View
          style={styles.window}
          onLayout={(e) => {
            width.value = e.nativeEvent.layout.width;
          }}>
          <Animated.View style={[styles.grid, sliding]}>
            {days.map((day) => {
              const time = day.getTime();
              const inMonth = isSameMonth(day, month);
              const selectable = inMonth && time >= todayTime && time <= last.getTime();
              // Not limited to this month's days: a range into December is drawn
              // over the first days of December that November's last week shows.
              const isStart = startTime === time;
              const isEnd = endTime === time;
              const chosen = isStart || isEnd;
              const between =
                isRange && time >= (startTime ?? 0) && time <= (endTime ?? 0);
              const isToday = inMonth && isSameDay(day, today);

              return (
                <Pressable
                  key={time}
                  style={styles.cell}
                  disabled={!selectable}
                  // Neighbouring months' days are decoration; a reader skips them.
                  accessible={inMonth}
                  accessibilityRole="button"
                  accessibilityLabel={spoken.format(day)}
                  accessibilityState={{ selected: chosen || between, disabled: !selectable }}
                  onPress={() => {
                    haptic.select();
                    onPick(day);
                  }}>
                  {between ? (
                    <View
                      style={[styles.band, isStart && styles.bandStart, isEnd && styles.bandEnd]}
                    />
                  ) : null}
                  {chosen ? <View style={styles.chosen} /> : null}
                  <Text
                    style={[
                      styles.day,
                      !selectable && styles.dayDimmed,
                      chosen && styles.dayChosen,
                    ]}>
                    {day.getDate()}
                  </Text>
                  {isToday && !chosen ? <View style={styles.todayDot} /> : null}
                </Pressable>
              );
            })}
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
}

/** Midnight of a date's day, as a number to compare cells against. */
function dayTime(value: Date): number {
  const day = new Date(value);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

type ArrowProps = {
  icon: 'chevron-left' | 'chevron-right';
  label: string;
  disabled: boolean;
  onPress: () => void;
};

function Arrow({ icon, label, disabled, onPress }: ArrowProps) {
  return (
    <Pressable
      style={styles.arrow}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      onPress={onPress}>
      <Feather name={icon} size={T.title.arrow} color={disabled ? T.dimmed : Colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: T.title.gap,
    marginBottom: T.title.bottom,
  },
  titleText: {
    textAlign: 'center',
    fontFamily: FontFamily.medium,
    fontSize: T.title.size,
    color: Colors.text,
  },
  arrow: {
    width: T.title.hit,
    height: T.title.hit,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    marginBottom: T.weekdayBottom,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: FontFamily.regular,
    fontSize: T.weekdaySize,
    color: Colors.textDim,
  },
  // What the grid slides behind.
  window: {
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  // A seventh of the row; a percentage, so seven always fit.
  cell: {
    width: `${100 / 7}%`,
    height: T.cellHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The stretch between the two days: full cell width, cut to half under each end.
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: T.chosen.size,
    backgroundColor: T.rangeBg,
  },
  bandStart: {
    left: '50%',
  },
  bandEnd: {
    right: '50%',
  },
  chosen: {
    position: 'absolute',
    width: T.chosen.size,
    height: T.chosen.size,
    borderRadius: T.chosen.radius,
    backgroundColor: T.chosen.bg,
    borderWidth: 1,
    borderColor: T.chosen.border,
  },
  day: {
    fontFamily: FontFamily.regular,
    fontSize: T.daySize,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  dayDimmed: {
    color: T.dimmed,
  },
  dayChosen: {
    fontFamily: FontFamily.semibold,
  },
  todayDot: {
    position: 'absolute',
    bottom: T.todayDotBottom,
    width: T.todayDot,
    height: T.todayDot,
    borderRadius: T.todayDot / 2,
    backgroundColor: Colors.textMuted,
  },
});
