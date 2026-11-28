/**
 * 04's time picker — the hour and minute wheels for one of the two moments,
 * in **a native iOS sheet** (2026-11-28, the user: "a real card that comes
 * from bottom to top … swipe it down … like iOS would do it"). It replaces
 * the app's own `Sheet` in a `Modal`, which had to be locked: its drag
 * fought the wheels. The system's sheet (`presentation: 'formSheet'`, as
 * tall as its content, with a grabber — set in the root layout) knows how to
 * live with scrolling content, dims the screen behind it and is dismissed by
 * a swipe down or a tap outside.
 *
 * The time is staged here and only handed back on Done. Done is off, with a
 * line saying why, while the staged moment is not allowed: before
 * `notBefore` (now for the start; the later of now and the start for the
 * end). Those times are greyed on the wheels, which roll on past them; Done
 * stays as the last guard.
 *
 * The request comes through `lib/time-request.ts`.
 *
 * No `flex: 1` on the root: the sheet measures this view to size itself.
 *
 * **`collapsable={false}` on the root and the head is load-bearing.**
 * react-native-screens takes a scroll view that is a direct child of the
 * sheet (or first in its chain of first children) for the sheet's own and
 * resizes it to the whole sheet. With the plain views flattened away, that
 * was the hour wheel: it stood at the left edge, as tall as the sheet
 * (seen on a device, 2026-11-28).
 */

import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PillButton } from '@/components/ui/pill-button';
import { TimeWheel } from '@/components/ui/time-wheel';
import { Body, Display, Label } from '@/components/ui/typography';
import { EndCalendar, Ending, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { formatEndDate } from '@/lib/event-end';
import { pendingTimeRequest, type TimeSheetRequest } from '@/lib/time-request';

const T = EndCalendar.sheet;

export default function TimeSheetScreen() {
  const router = useRouter();
  // Read once: the sheet belongs to the request it was opened for.
  const [request] = useState(pendingTimeRequest);

  useEffect(() => {
    // Opened without a request (a restored route): nothing to set.
    if (!request) router.back();
    return () => request?.onClose();
  }, [request, router]);

  if (!request) return null;
  return (
    <Picker
      request={request}
      onDone={(moment) => {
        request.onDone(moment);
        router.back();
      }}
    />
  );
}

type PickerProps = {
  request: TimeSheetRequest;
  onDone: (moment: Date) => void;
};

function Picker({ request, onDone }: PickerProps) {
  const insets = useSafeAreaInsets();
  // A sheet sized to its content does not stretch this view: without a width
  // of its own it shrinks around the wheels and everything sits at the left.
  const { width } = useWindowDimensions();
  const [staged, setStaged] = useState(request.moment);

  // To the minute: "now" must not fail against the seconds that have passed.
  const floor = Math.floor(request.notBefore.getTime() / 60_000);
  const at = Math.floor(staged.getTime() / 60_000);
  const allowed = request.inclusive ? at >= floor : at > floor;
  /** The first minute the wheels offer; everything before it is greyed out. */
  const earliest = new Date((request.inclusive ? floor : floor + 1) * 60_000);

  return (
    <View
      collapsable={false}
      style={[styles.root, { width, paddingBottom: insets.bottom + Spacing.lg }]}>
      <View collapsable={false} style={styles.head}>
        <Label small>{request.label}</Label>
        <Display size="sm">{formatEndDate(staged)}</Display>
      </View>

      {/* The staged time, not the request's: the wheels build each change on it. */}
      <TimeWheel value={staged} onChange={setStaged} min={earliest} />

      <Body small color={Ending.answer.pastColor} style={styles.note}>
        {allowed ? ' ' : request.tooEarly}
      </Body>

      <PillButton label={t('common.done')} disabled={!allowed} onPress={() => onDone(staged)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: Spacing.screenX,
    // Clear of the system's grabber.
    paddingTop: T.top,
  },
  head: {
    alignItems: 'center',
    gap: T.headGap,
    marginBottom: T.headBottom,
  },
  note: {
    textAlign: 'center',
    marginTop: T.noteTop,
    marginBottom: T.noteBottom,
  },
});
