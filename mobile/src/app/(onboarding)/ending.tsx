/**
 * 04 · Onboarding — Start and end
 *
 * "When does it start and end?" — the first and the last day on one month
 * calendar (`MonthCalendar`, which also pages sideways under the finger), and
 * a time for each.
 *
 * **Rebuilt 2026-11-28 (the user, from a reference), replacing the two wheels
 * of 2026-11-15.** Nothing is chosen at first. The first tap is a one-day
 * event: it starts that day at noon — or right now, if that day is today —
 * and ends at 23:59. A second tap on a later day makes that the last
 * day; on an earlier one, the first. A tap after that starts over. Under the
 * calendar stand two small tiles, the start on the left and the end on the
 * right (day, time); tapping one opens a sheet with the hour and minute
 * wheels for it (`TimeSheet`), which will not hand back a time in the past —
 * or, for the end, one that is not after the start.
 *
 * **The end is what the server knows** (`endsAt`, as `createEvent()` wants
 * it). The start is kept on the draft only: nothing starts an event on its own
 * yet, so the host still taps "Start the Event". Building that is a server
 * change (a column, a setter, a cron job) that has not been made.
 *
 * Nothing is staged and there is no Done button. Continue waits for a day,
 * for an end that is still ahead, and for an end after the start.
 *
 * The ambient glow is not rendered here; it lives in (onboarding)/_layout.tsx so
 * it can travel between screens. `useGlow` just claims this screen's position.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';

import { MonthCalendar } from '@/components/ui/month-calendar';
import { PillButton } from '@/components/ui/pill-button';
import { PressScale } from '@/components/ui/press-scale';
import { Rise } from '@/components/ui/rise';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { em } from '@/components/ui/rich';
import { Body, Display, Label } from '@/components/ui/typography';
import { Colors, EndCalendar, Ending, Motion, Spacing } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';
import { formatEndDate, formatEndTime, formatTimeUntil } from '@/lib/event-end';
import { haptic } from '@/lib/haptics';
import { requestTime } from '@/lib/time-request';
import { useEventEdit } from '@/lib/event-edit';
import { setEventEnd, setEventStart } from '@/lib/events';
import { useGlow, useOnboarding, useStep } from '@/lib/onboarding-draft';

const T = EndCalendar.time;

/** Minutes after midnight. */
function minutesOf(value: Date): number {
  return value.getHours() * 60 + value.getMinutes();
}

function at(day: Date, minutes: number): Date {
  const moment = new Date(day);
  moment.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return moment;
}

function dayOf(value: Date): Date {
  return at(value, 0);
}

/** Now, when the first day is today (the user: "start time is now"); noon on any other day. */
function defaultStartMinutes(day: Date, now: Date): number {
  return dayOf(day).getTime() === dayOf(now).getTime() ? minutesOf(now) : T.startMinutes;
}

type Range = {
  startDay: Date;
  endDay: Date;
  startMinutes: number;
  endMinutes: number;
  /** Both days were picked; the next tap starts over. */
  complete: boolean;
};

/** A start closer than this is "now": nothing is planned. */
const START_MARGIN_MS = 60_000;

export default function EndingScreen() {
  const router = useRouter();
  const { draft, patch } = useOnboarding();
  useGlow('ending');
  useStep(3);

  // Nothing chosen until a day is tapped. Returning restores the earlier choice.
  const [range, setRange] = useState<Range | null>(() => {
    if (!draft.endsAt) return null;
    const start = draft.startsAt ?? draft.endsAt;
    return {
      startDay: dayOf(start),
      endDay: dayOf(draft.endsAt),
      startMinutes: draft.startsAt ? minutesOf(draft.startsAt) : T.startMinutes,
      endMinutes: minutesOf(draft.endsAt),
      complete: dayOf(start).getTime() !== dayOf(draft.endsAt).getTime(),
    };
  });

  /** Whose time sheet is up. */
  const [open, setOpen] = useState<'start' | 'end' | null>(null);

  // Read per render rather than held in state: a screen left open past the chosen
  // moment should go invalid on its own, not stay valid against a stale "now".
  const now = new Date();
  const startsAt = range ? at(range.startDay, range.startMinutes) : null;
  const endsAt = range ? at(range.endDay, range.endMinutes) : null;
  const until = endsAt ? formatTimeUntil(endsAt, now) : null;
  const ordered = startsAt !== null && endsAt !== null && endsAt.getTime() > startsAt.getTime();
  const isValid = until !== null && ordered;

  function pickDay(day: Date) {
    setRange((current) => {
      // The first day, or a fresh start after both were picked: a one-day event.
      if (!current || current.complete) {
        return {
          startDay: day,
          endDay: day,
          startMinutes: current?.startMinutes ?? defaultStartMinutes(day, new Date()),
          endMinutes: current?.endMinutes ?? T.endMinutes,
          complete: false,
        };
      }
      const picked = day.getTime();
      if (picked > current.startDay.getTime()) return { ...current, endDay: day, complete: true };
      if (picked < current.startDay.getTime()) return { ...current, startDay: day, complete: true };
      return current;
    });
  }

  /**
   * Opens the time sheet for one of the two moments. The start may be "now";
   * the end has to lie after both now and the start.
   */
  function show(which: 'start' | 'end') {
    if (!startsAt || !endsAt) return;
    haptic.select();
    const startIsLater = startsAt.getTime() > now.getTime();
    requestTime({
      ...(which === 'start'
        ? {
            label: t('onboarding.endingStarts'),
            moment: startsAt,
            notBefore: now,
            inclusive: true,
            tooEarly: t('onboarding.endingPast'),
          }
        : {
            label: t('onboarding.endingEnds'),
            moment: endsAt,
            notBefore: startIsLater ? startsAt : now,
            inclusive: false,
            tooEarly: startIsLater ? t('onboarding.endingBeforeStart') : t('onboarding.endingPast'),
          }),
      onDone: (moment) => {
        const minutes = minutesOf(moment);
        setRange((current) =>
          current
            ? which === 'start'
              ? { ...current, startMinutes: minutes }
              : { ...current, endMinutes: minutes }
            : current
        );
      },
      onClose: () => setOpen(null),
    });
    setOpen(which);
    router.push('/time-sheet');
  }

  const { edit, saving, save } = useEventEdit();

  /**
   * Editing: the end always, the automatic start only before the event runs
   * (a start that is already here is cleared — the host starts it by hand).
   * In the order the server accepts: it refuses a start past the current end
   * and an end before the current start.
   */
  async function saveDates(start: Date, end: Date) {
    if (!edit) return;
    if (edit.status !== 'setup') {
      await setEventEnd(edit.eventId, end);
      return;
    }
    const planned = start.getTime() > new Date().getTime() + START_MARGIN_MS ? start : null;
    if (planned && planned.getTime() >= new Date(edit.endsAt).getTime()) {
      await setEventEnd(edit.eventId, end);
      await setEventStart(edit.eventId, planned);
    } else {
      await setEventStart(edit.eventId, planned);
      await setEventEnd(edit.eventId, end);
    }
  }

  function handleContinue() {
    if (!isValid || !startsAt || !endsAt) return;
    if (edit) {
      void save(() => saveDates(startsAt, endsAt));
      return;
    }
    patch({ startsAt, endsAt });
    router.push('/(onboarding)/reveal');
  }

  return (
    <Screen transparent>
      <ScreenHeader style={styles.header} />

      {/* Scrolls where it has to: the calendar and two times are a tall column. */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}>
        <Rise>
          <Display size="md" style={styles.headline}>
            {em(
              t('onboarding.endingHeadline', {
                name: draft.filmName?.trim() || t('onboarding.inviteNameFallback'),
              })
            )}
          </Display>
        </Rise>

        <MonthCalendar
          start={range?.startDay ?? null}
          end={range?.endDay ?? null}
          onPick={pickDay}
        />

        {/* The times arrive with the first day picked. */}
        {range && startsAt && endsAt ? (
          <Animated.View
            entering={FadeInDown.duration(Motion.duration).easing(
              Easing.bezier(...Motion.bezier).factory()
            )}
            style={styles.times}>
            <View style={styles.tiles}>
              <TimeTile
                label={t('onboarding.endingStarts')}
                moment={startsAt}
                open={open === 'start'}
                onPress={() => show('start')}
              />
              <TimeTile
                label={t('onboarding.endingEnds')}
                moment={endsAt}
                open={open === 'end'}
                onPress={() => show('end')}
              />
            </View>

            <Body
              small
              color={isValid ? Colors.textDim : Ending.answer.pastColor}
              style={styles.until}>
              {!ordered
                ? t('onboarding.endingBeforeStart')
                : until !== null
                  ? t('onboarding.endingDeveloped', { until })
                  : t('onboarding.endingPast')}
            </Body>
          </Animated.View>
        ) : null}
      </ScrollView>

      <PillButton
        label={edit ? t('common.save') : t('common.continue')}
        icon={edit ? undefined : 'arrow-right'}
        onPress={handleContinue}
        disabled={!isValid || saving}
        style={styles.cta}
      />
    </Screen>
  );
}

type TimeTileProps = {
  label: string;
  moment: Date;
  open: boolean;
  onPress: () => void;
};

/** "Starts", the day, and the time — a small tile that opens its slider. */
function TimeTile({ label, moment, open, onPress }: TimeTileProps) {
  const date = formatEndDate(moment);
  const time = formatEndTime(moment);
  const state = open ? 1 : 0;
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${label}: ${date}, ${time}`}
      onPress={onPress}
      style={[
        styles.tile,
        { backgroundColor: T.tile.bg[state], borderColor: T.tile.border[state] },
      ]}>
      <View style={styles.tileWhen}>
        <Label small>{label}</Label>
        <Body small color={Colors.textMuted} numberOfLines={1}>
          {date}
        </Body>
      </View>
      <Text style={styles.timeValue}>{time}</Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: Ending.headerGap,
  },
  scroll: {
    flex: 1,
    marginHorizontal: -Spacing.screenX,
  },
  scrollContent: {
    paddingHorizontal: Spacing.screenX,
  },
  headline: {
    textAlign: 'center',
    marginBottom: Ending.headlineGap,
  },
  times: {
    marginTop: T.top,
    gap: T.gap,
  },
  tiles: {
    flexDirection: 'row',
    gap: T.gap,
  },
  tile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: T.tile.paddingY,
    paddingHorizontal: T.tile.paddingX,
    borderRadius: T.tile.radius,
    borderWidth: 1,
  },
  tileWhen: {
    flexShrink: 1,
    gap: T.labelGap,
  },
  timeValue: {
    ...Typography.endAnswer,
    fontSize: T.valueSize,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  until: {
    textAlign: 'center',
    marginTop: T.untilTop,
  },
  cta: {
    marginTop: Ending.ctaGap,
    marginBottom: Spacing.screenBottom,
  },
});
