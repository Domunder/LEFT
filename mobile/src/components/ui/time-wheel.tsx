/**
 * The time wheel behind 04's Ending Time pill.
 *
 * Hour and minute columns — plus AM/PM where the locale wants it — running under
 * one selection band, the iOS Clock app's arrangement. Each column is a `Wheel`;
 * the curve and the fade live there, and this owns the band, the layout and the
 * split/merge back onto the stored moment.
 *
 * Both number columns are endless: minutes run 58, 59, 00, 01 and hours 22, 23,
 * 00, 01, in either direction, so setting a time near midnight is one flick
 * rather than a long scroll back the other way. The meridiem column is not — two
 * rows spinning forever would only be a way to lose track of which is showing.
 *
 * A column reports when it settles on a new row. With `min`, times before it
 * are greyed out and cannot be rested on (2026-11-28, the user).
 *
 * The band is drawn here rather than per column so it is one continuous shape
 * across all of them, as Apple's is — three separate bands with gaps between them
 * would read as three controls.
 */

import { StyleSheet, View } from 'react-native';

import { Wheel as WheelToken } from '@/constants/theme';
import { t } from '@/i18n';
import {
  hourOptions,
  minuteOptions,
  prefersHour24,
  toClockParts,
  toHour24,
} from '@/lib/event-end';
import { Wheel, type WheelItem } from './wheel';

type TimeWheelProps = {
  /** The moment currently stored. Its clock seeds the columns; its day is kept. */
  value: Date;
  /** The whole moment with the new clock time on it. */
  onChange: (next: Date) => void;
  /**
   * The earliest minute that may be chosen. Hours and minutes before it are
   * greyed and the wheels will not rest on them; a choice that would fall
   * before it is moved to it.
   */
  min?: Date;
};

export function TimeWheel({ value, onChange, min }: TimeWheelProps) {
  // Pure functions of the device locale, which cannot change while the panel is
  // open, so there is nothing to hold in state.
  const hour24 = prefersHour24();
  const parts = toClockParts(value, hour24);

  const hours = hourOptions(hour24);
  const minutes = minuteOptions();

  /** Rebuild the whole moment, keeping the day. */
  function setClock(hour: number, minute: number, isPm: boolean) {
    const next = new Date(value);
    next.setHours(hour24 ? hour : toHour24(hour, isPm), minute, 0, 0);
    // 14:50 with the hour turned back to the current one, at 13:20 → 13:20.
    onChange(next.getTime() < floor ? new Date(floor) : next);
  }

  const floor = min ? Math.floor(min.getTime() / 60_000) * 60_000 : -Infinity;
  /** Whether that clock time on the value's day lies before the earliest one. */
  function isPast(hour: number, minute: number): boolean {
    const moment = new Date(value);
    moment.setHours(hour, minute, 0, 0);
    return moment.getTime() < floor;
  }
  const hourNow = value.getHours();

  return (
    <View style={styles.root}>
      <View style={styles.band} pointerEvents="none" />

      <View style={styles.columns}>
        <Wheel
          items={numerals(hours, 'h', (hour) =>
            // Greyed once even its last minute is past.
            isPast(hour24 ? hour : toHour24(hour, parts.isPm), 59)
          )}
          index={Math.max(0, hours.indexOf(parts.hour))}
          onIndexChange={(i) => setClock(hours[i], parts.minute, parts.isPm)}
          loop
          accessibilityLabel={t('dates.hour')}
        />

        <Wheel
          items={numerals(minutes, 'm', (minute) => isPast(hourNow, minute))}
          index={Math.max(0, minutes.indexOf(parts.minute))}
          onIndexChange={(i) => setClock(parts.hour, minutes[i], parts.isPm)}
          loop
          accessibilityLabel={t('dates.minute')}
        />

        {/*
          Only on a 12-hour locale, where the hour column runs 1-12 and cannot say
          which half of the day it means. A third wheel rather than a pair of
          buttons, so the whole control turns the same way.
        */}
        {!hour24 && (
          <Wheel
            items={[
              { key: 'am', label: t('dates.am'), disabled: isPast(11, 59) },
              { key: 'pm', label: t('dates.pm') },
            ]}
            index={parts.isPm ? 1 : 0}
            onIndexChange={(i) => setClock(parts.hour, parts.minute, i === 1)}
            accessibilityLabel={t('dates.amOrPm')}
          />
        )}
      </View>
    </View>
  );
}

/** Zero-padded rows, so 09 and 10 are the same width in the column. */
function numerals(
  values: number[],
  prefix: string,
  disabled: (value: number) => boolean
): WheelItem[] {
  return values.map((value) => ({
    key: `${prefix}${value}`,
    label: String(value).padStart(2, '0'),
    disabled: disabled(value),
  }));
}

const styles = StyleSheet.create({
  root: {
    height: WheelToken.itemHeight * WheelToken.visibleCount,
    justifyContent: 'center',
  },
  columns: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: WheelToken.columnGap,
  },
  // Centred by construction: the wheel shows an odd number of rows, so half the
  // leftover height sits above the middle one.
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (WheelToken.itemHeight * (WheelToken.visibleCount - 1)) / 2,
    height: WheelToken.itemHeight,
    borderRadius: WheelToken.band.radius,
    backgroundColor: WheelToken.band.bg,
  },
});
