/**
 * 04.2 · When the photos show (1.3.0, the plan's step 5). Not in the prototype.
 *
 * The host decides when everyone sees everyone's photos:
 *  - **During the event** — as they are taken; nothing is hidden.
 *  - **When it ends** — LEFT's original rule and the preselection.
 *  - **Later** — some hours after the end ("the morning after").
 *
 * **Rebuilt 2026-11-28 (the user, from a reference):** three sample prints
 * side by side — a bride with her friends, a dance floor, a toast — each with
 * a guest's name, and under them the three choices as tiles in a row. The
 * prints *are* the explanation: sharp for a live reveal; blurred with a lock
 * and the event's real end from 04 for "when it ends"; blurred with the later
 * date for a delay. One line under them says the same in words. The delay is
 * set by the hour with − and + (1 to 168 hours, what the server takes; held
 * down, a button keeps stepping). The radio
 * list with a paragraph per choice is gone.
 *
 * The choices stand in the order they happen (during, at the end, later), so
 * the default is the middle one.
 *
 * The choice rides in the draft; 05.1 writes it right after the event exists
 * (`setEventReveal`). The server holds it in RLS (`is_event_revealed()`), and
 * it cannot change once the event has started.
 */

import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

import { PillButton } from '@/components/ui/pill-button';
import { PressScale } from '@/components/ui/press-scale';
import { em } from '@/components/ui/rich';
import { Rise } from '@/components/ui/rise';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Body, Display } from '@/components/ui/typography';
import { Colors, RevealStep as T, Spacing } from '@/constants/theme';
import { FontFamily } from '@/constants/typography';
import { t, type TKey } from '@/i18n';
import { defaultEndsAt, formatEndDate, formatEndTime } from '@/lib/event-end';
import {
  DEFAULT_REVEAL,
  setEventReveal,
  type RevealChoice,
  type RevealMode,
} from '@/lib/events';
import { haptic } from '@/lib/haptics';
import { useEventEdit } from '@/lib/event-edit';
import { useGlow, useOnboarding, useStep } from '@/lib/onboarding-draft';

type IconName = React.ComponentProps<typeof Feather>['name'];

/** In the order they happen. */
const MODES: readonly { mode: RevealMode; icon: IconName; titleKey: TKey; bodyKey: TKey }[] = [
  { mode: 'live', icon: 'eye', titleKey: 'onboarding.revealLive', bodyKey: 'onboarding.revealLiveBody' },
  { mode: 'end', icon: 'lock', titleKey: 'onboarding.revealEnd', bodyKey: 'onboarding.revealEndBody' },
  { mode: 'delayed', icon: 'clock', titleKey: 'onboarding.revealDelayed', bodyKey: 'onboarding.revealDelayedBody' },
];

/** Bundled stock pictures; credits beside the files. */
const PRINTS: readonly { photo: number; nameKey: TKey }[] = [
  { photo: require('@/assets/images/reveal/reveal-wedding.jpg'), nameKey: 'onboarding.revealGuestA' },
  { photo: require('@/assets/images/reveal/reveal-dance.jpg'), nameKey: 'onboarding.revealGuestB' },
  { photo: require('@/assets/images/reveal/reveal-toast.jpg'), nameKey: 'onboarding.revealGuestC' },
];

export default function RevealScreen() {
  const router = useRouter();
  const { draft, patch } = useOnboarding();
  useGlow('ending');
  useStep(4);

  const [choice, setChoice] = useState<RevealChoice>(draft.reveal ?? DEFAULT_REVEAL);
  const { edit, saving, save } = useEventEdit();
  // 04 always fills this; the fallback only keeps a deep link here from crashing.
  const [fallbackEnd] = useState(defaultEndsAt);
  const endsAt = draft.endsAt ?? fallbackEnd;

  const showsAt =
    choice.mode === 'delayed'
      ? new Date(endsAt.getTime() + (choice.delayHours ?? T.delay.start) * 3_600_000)
      : endsAt;
  const when = { date: formatEndDate(showsAt), time: formatEndTime(showsAt) };
  const caption =
    choice.mode === 'live'
      ? t('onboarding.revealCaptionLive')
      : choice.mode === 'end'
        ? t('onboarding.revealCaptionEnd', when)
        : t('onboarding.revealCaptionDelayed', when);

  function select(mode: RevealMode) {
    if (mode === choice.mode) return;
    haptic.select();
    setChoice({
      mode,
      delayHours: mode === 'delayed' ? (choice.delayHours ?? T.delay.start) : null,
    });
  }

  /** One hour more or less, within what the server takes. */
  function step(by: number) {
    setChoice((current) => {
      const hours = current.delayHours ?? T.delay.start;
      const next = Math.min(T.delay.max, Math.max(T.delay.min, hours + by));
      if (next === hours) return current;
      haptic.tick();
      return { mode: 'delayed', delayHours: next };
    });
  }

  const hidden = choice.mode !== 'live';
  const delayHours = choice.delayHours ?? T.delay.start;

  return (
    <Screen transparent>
      <ScreenHeader style={styles.header} />

      <Rise>
        <Display size="xl" style={styles.headline}>
          {em(t('onboarding.revealHeadline'))}
        </Display>
      </Rise>

      <Rise index={1}>
        <View style={styles.prints} accessible accessibilityRole="image" accessibilityLabel={caption}>
          {PRINTS.map((print) => (
            <Print
              key={print.nameKey}
              photo={print.photo}
              name={t(print.nameKey)}
              hidden={hidden}
              date={when.date}
              time={when.time}
            />
          ))}
        </View>
        <Body small color={Colors.textDim} style={styles.caption}>
          {caption}
        </Body>
      </Rise>

      {/* Takes the slack, so the choices sit above the button on any screen. */}
      <View style={styles.spacer} />

      <Rise index={2}>
        <View accessibilityRole="radiogroup" style={styles.options}>
          {MODES.map(({ mode, icon, titleKey, bodyKey }) => {
            const selected = mode === choice.mode;
            const state = selected ? 1 : 0;
            return (
              <PressScale
                key={mode}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${t(titleKey)}. ${t(bodyKey)}`}
                onPress={() => select(mode)}
                style={[
                  styles.option,
                  { backgroundColor: T.option.bg[state], borderColor: T.option.border[state] },
                ]}>
                <Feather name={icon} size={T.option.icon} color={T.option.color[state]} />
                <Text style={[styles.optionLabel, { color: T.option.color[state] }]}>
                  {t(titleKey)}
                </Text>
              </PressScale>
            );
          })}
        </View>

        {/* How much later, by the hour. The row keeps its height, so nothing jumps. */}
        <View style={styles.delay}>
          {choice.mode === 'delayed' ? (
            <View style={styles.stepper}>
              <StepButton
                icon="minus"
                label={t('onboarding.revealDelayLess')}
                disabled={delayHours <= T.delay.min}
                onStep={() => step(-1)}
              />
              {/* Short on screen — the cards and the line above carry the date; spoken in full. */}
              <Text
                style={styles.delayValue}
                accessibilityLiveRegion="polite"
                accessibilityLabel={t('onboarding.revealDelayAfter', { count: delayHours })}>
                {t('onboarding.revealDelayShort', { count: delayHours })}
              </Text>
              <StepButton
                icon="plus"
                label={t('onboarding.revealDelayMore')}
                disabled={delayHours >= T.delay.max}
                onStep={() => step(1)}
              />
            </View>
          ) : null}
        </View>
      </Rise>

      <PillButton
        label={edit ? t('common.save') : t('common.continue')}
        icon={edit ? undefined : 'arrow-right'}
        disabled={saving}
        onPress={() => {
          if (edit) {
            void save(() => setEventReveal(edit.eventId, choice));
            return;
          }
          patch({ reveal: choice });
          router.push('/(onboarding)/cover');
        }}
        style={styles.cta}
      />
    </Screen>
  );
}

type StepButtonProps = {
  icon: 'minus' | 'plus';
  label: string;
  disabled: boolean;
  onStep: () => void;
};

/** One step per tap; held down, it keeps stepping. */
function StepButton({ icon, label, disabled, onStep }: StepButtonProps) {
  const repeat = useRef<ReturnType<typeof setInterval> | null>(null);
  // The interval outlives the render it was started in.
  const latest = useRef(onStep);
  latest.current = onStep;

  function stop() {
    if (repeat.current !== null) clearInterval(repeat.current);
    repeat.current = null;
  }

  useEffect(() => stop, []);
  // At the end of the range the button goes off under the finger.
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onStep}
      onLongPress={() => {
        stop();
        repeat.current = setInterval(() => latest.current(), T.delay.repeatMs);
      }}
      onPressOut={stop}
      style={[styles.stepButton, disabled && styles.stepButtonDisabled]}>
      <Feather name={icon} size={T.delay.icon} color={Colors.text} />
    </PressScale>
  );
}

type PrintProps = {
  photo: number;
  name: string;
  /** Blurred, with the lock and the date it shows; sharp otherwise. */
  hidden: boolean;
  date: string;
  time: string;
};

/** Someone's photo as the other guests see it: hidden until a date, or not at all. */
function Print({ photo, name, hidden, date, time }: PrintProps) {
  // The dependency array is required: `hidden` is a plain prop read in a worklet.
  // A fade also under reduced motion: nothing travels.
  const veil = useAnimatedStyle(
    () => ({
      opacity: withTiming(hidden ? 1 : 0, {
        duration: T.card.fadeMs,
        reduceMotion: ReduceMotion.Never,
      }),
    }),
    [hidden]
  );

  return (
    <View style={styles.print}>
      <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />

      <Animated.View style={[StyleSheet.absoluteFill, veil]}>
        <Image
          source={photo}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={T.card.blur}
        />
        <View style={[StyleSheet.absoluteFill, styles.dim]} />
      </Animated.View>

      <LinearGradient
        colors={[...T.card.shade]}
        locations={[...T.card.shadeStops]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <Animated.View style={[styles.meta, veil]}>
        <Feather name="lock" size={T.card.lock} color={Colors.text} />
        <Text style={styles.metaText} numberOfLines={2}>
          {date}
          {'\n'}
          {time}
        </Text>
      </Animated.View>

      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: T.headerGap,
  },
  headline: {
    textAlign: 'center',
    marginBottom: T.headlineGap,
  },
  prints: {
    flexDirection: 'row',
    gap: T.card.gap,
  },
  print: {
    flex: 1,
    aspectRatio: T.card.aspect,
    borderRadius: T.card.radius,
    borderWidth: 1,
    borderColor: T.card.border,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceFaint,
    justifyContent: 'space-between',
    padding: T.card.padding,
  },
  dim: {
    backgroundColor: T.card.dim,
  },
  meta: {
    flexDirection: 'row',
    gap: T.card.lockGap,
  },
  metaText: {
    flex: 1,
    fontFamily: FontFamily.medium,
    fontSize: T.card.metaSize,
    lineHeight: T.card.metaLine,
    color: Colors.text,
  },
  name: {
    fontFamily: FontFamily.displayMedium,
    fontSize: T.card.nameSize,
    color: Colors.text,
  },
  caption: {
    textAlign: 'center',
    marginTop: T.captionGap,
    minHeight: T.captionMinHeight,
  },
  spacer: {
    flex: 1,
  },
  options: {
    flexDirection: 'row',
    gap: T.option.gap,
    marginTop: T.option.top,
  },
  option: {
    flex: 1,
    minHeight: T.option.minHeight,
    justifyContent: 'space-between',
    padding: T.option.padding,
    borderRadius: T.option.radius,
    borderWidth: 1,
  },
  optionLabel: {
    fontFamily: FontFamily.medium,
    fontSize: T.option.labelSize,
    lineHeight: T.option.labelLine,
  },
  delay: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: T.delay.top,
    height: T.delay.height,
  },
  // One control, not three loose pieces: a capsule with a key at each end.
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.delay.capsule.gap,
    padding: T.delay.capsule.padding,
    borderRadius: T.delay.height / 2,
    borderWidth: 1,
    borderColor: T.delay.capsule.border,
    backgroundColor: T.delay.capsule.bg,
  },
  delayValue: {
    minWidth: T.delay.valueMinWidth,
    textAlign: 'center',
    fontFamily: FontFamily.numeric,
    fontSize: T.delay.valueSize,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  stepButton: {
    width: T.delay.button,
    height: T.delay.button,
    borderRadius: T.delay.button / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.delay.bg,
  },
  stepButtonDisabled: {
    opacity: T.delay.disabledOpacity,
  },
  cta: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.screenBottom,
  },
});
