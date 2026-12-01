/**
 * 05.1 · Onboarding — Group and roll
 *
 * **Two questions, both visible, both answerable**: how many people, and how
 * many shots each of them gets. A host knows roughly who is coming, and "24
 * shots each" is a unit anyone who has held a disposable camera understands.
 *
 * The two answers are independent — changing the group does not touch the roll —
 * and together they decide the price (lib/tiers.ts, 2026-12-01): free up to 25
 * guests, then the group's price — $9.99 up to 50, $19.99 up to 100, $39.99 up
 * to 150, $59.99 up to 200, $89.99 for unlimited guests — and the unlimited
 * roll adds $9.99 to any group. One summary card under the two questions
 * lists the parts and the sum (`PlanReceipt`), and the button carries the sum.
 * `tierFor()` mirrors that for the button; `create_event()` enforces it, so a
 * modified client gets a refusal rather than a free event.
 *
 * The price is on the button that charges it; under the choices a paid event
 * says only "No subscription." (the user's call, 2026-11-15).
 *
 * **Laid out again 2026-12-01 (the user: on an iPhone the pricing looked
 * bad).** The price stood in three places — a tag beside the group, a line
 * under the rolls, the button — on a column too long for the screen. Now:
 * each question is a label with its answer at the right end of the same row
 * ("Guests · Up to 100 people"), the subcopy and the divider are gone, the
 * close-up is shorter, and one card adds it up: the group, the roll, a
 * creator's discount, the total with "No subscription." beside it. The card
 * keeps its height for a free event ("Free", "Included"), so a pick moves
 * nothing. **Not seen on a device.**
 *
 * **Rebuilt for 1.3.0 (2026-11-28, the plan's step 4):**
 *  - The group is one segment bar with a sliding thumb (`GroupSegments`),
 *    and what that group costs stands beside "Up to N people" — "Free" or the
 *    tier's price. This puts the price in a second place besides the button,
 *    against the 2026-11-15 call above; flagged to the user.
 *  - The roll is chosen under a close-up of the top of an iPhone (`PhoneFrame`
 *    + `CameraMock`, cut off below the counter — the user, 2026-11-28, from
 *    a reference; it stood small beside the cards before): the event's
 *    picture, its name and 13's own counter, which rolls to the picked
 *    number. The six rolls are one row under it.
 *  - After the event exists the host lands on 10 with the QR sheet open
 *    (`invite-sheet`; 2026-11-28, the user — "Your film is ready" and the
 *    full-screen 09 are gone).
 *
 * **Missions are not asked here** (2026-11-28, the user; a switch stood under
 * the roll since 2026-11-17). An event is created with missions off, and the
 * host switches them on and plans them from 10's Missions row before the start.
 *
 * Deviations from the prototype (which drew a film-length dial here, for video):
 *  - The roll row replaces the dial and its legend.
 *  - The artboard pads this screen to 24px; it keeps the flow's standard 28.
 *  - The CTA carries no arrow icon, unlike 02/03/04.
 *
 * The ambient glow is not rendered here; it lives in (onboarding)/_layout.tsx so
 * it can travel between screens. `useGlow` just claims this screen's position.
 */

import { haptic } from '@/lib/haptics';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeInDown, LinearTransition } from 'react-native-reanimated';

import { CreatingOverlay } from '@/components/ui/creating-overlay';
import { CameraMock } from '@/components/ui/camera-mock';
import { GroupSegments } from '@/components/ui/group-segments';
import { PhoneFrame } from '@/components/ui/phone-frame';
import { PillButton } from '@/components/ui/pill-button';
import { PlanReceipt, type ReceiptLine } from '@/components/ui/plan-receipt';
import { RollChoices } from '@/components/ui/roll-choices';
import { Rise } from '@/components/ui/rise';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { em } from '@/components/ui/rich';
import { Caption, Display, Label } from '@/components/ui/typography';
import { DEFAULT_LOOK } from '@/constants/looks';
import {
  Colors,
  Motion,
  PlanSetup,
  RollSetup,
  Spacing,
  Springs,
  Creating,
} from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { useEventCreation, type CreationPhase } from '@/hooks/use-event-creation';
import { t } from '@/i18n';
import { setEventReveal, setEventStart } from '@/lib/events';
import { applyCover, choiceSource, DEFAULT_COVER } from '@/lib/event-cover';
import { draftToCreateEventInput, useGlow, useOnboarding, useStep } from '@/lib/onboarding-draft';
import {
  DEFAULT_GROUP_SIZE,
  DEFAULT_ROLL_SIZE,
  groupPresetFor,
  groupWords,
  rollWords,
  type RollSize,
} from '@/lib/roll';
import { messageFor } from '@/lib/auth-errors';
import { changeEventPlan, PurchaseCancelledError, type PlanChangePhase } from '@/lib/purchases';
import { requestCode } from '@/lib/code-request';
import {
  ctaLabel,
  discountedTier,
  loadPricing,
  rollAddOnPrice,
  tierFor,
  upgradeFor,
  usePricing,
  type CreatorCode,
  type EventTier,
} from '@/lib/tiers';

/** A start closer than this is "now": the host starts the event on 10. */
const START_MARGIN_MS = 60_000;

const EASING = Easing.bezier(...Motion.bezier).factory();

/** The group question arrives after the headline, the roll and the price trail it. */
const ENTER_DELAY = { group: 120, roll: 180, price: 240 } as const;

function entering(delay: number) {
  return FadeInDown.duration(Motion.duration).easing(EASING).delay(delay);
}

/**
 * How the sections move when the content grows or shrinks (the
 * "No subscription." line). Critically damped, no overshoot; under
 * reduced motion Reanimated skips it and the sections simply take their place.
 */
const LAYOUT = LinearTransition.springify(Springs.settle.duration).dampingRatio(
  Springs.settle.dampingRatio
);

/**
 * What the button says in each phase.
 *
 * `settling` gets its own sentence rather than sharing "Working…": the money is
 * already gone by then, and a generic label there reads as a hang at the exact
 * moment someone is watching for a charge to go through.
 *
 * A paid event names the price on the button itself. A button that opens a store
 * sheet without saying what it costs is the thing every store guideline is about.
 */
function ctaFor(phase: CreationPhase['kind'], tier: EventTier | null): string {
  switch (phase) {
    case 'purchasing':
      return t('onboarding.ctaOpeningStore');
    case 'settling':
      return t('onboarding.ctaConfirming');
    case 'creating':
      return t('onboarding.ctaWorking');
    default:
      return tier ? ctaLabel(tier) : t('onboarding.ctaCreate');
  }
}

export default function GroupSizeScreen() {
  const router = useRouter();
  const { draft, patch, reset } = useOnboarding();
  const creation = useEventCreation();
  useGlow('groupSize');
  useStep(6);

  // Preseeded like 02/03/04, so there is no empty state and the CTA is never
  // disabled. Returning to this screen restores the earlier choices.
  const [groupSize, setGroupSize] = useState(groupPresetFor(draft.maxMembers ?? DEFAULT_GROUP_SIZE));

  // `undefined` in the draft is "never asked"; null is a deliberate unlimited roll.
  const [rollSize, setRollSize] = useState<RollSize>(
    draft.rollSize === undefined ? DEFAULT_ROLL_SIZE : draft.rollSize
  );

  // What the mock camera shows, held from the first render: the draft is reset
  // after the create, and the camera behind the sheet must not change with it.
  const [scene] = useState(() => ({
    look: draft.look ?? DEFAULT_LOOK,
    source: choiceSource(draft.cover ?? DEFAULT_COVER),
    name: draft.filmName?.trim() || t('onboarding.inviteNameFallback'),
  }));

  /** The event exists and this screen is on its way out: no second create. */
  const [created, setCreated] = useState(false);
  /** The event exists and its last settings are being written. */
  const [finishing, setFinishing] = useState(false);

  // A mirror of the server's rule, for the copy and the button only. It
  // follows the server's free limit and the store's prices once they answer.
  const pricing = usePricing();
  useEffect(() => {
    void loadPricing();
  }, []);
  const listTier = tierFor(groupSize, rollSize, pricing);

  /*
    A creator's code (2026-11-30), typed in `code-sheet` and checked by the
    server. The event remembers it, paid or free; a paid event is bought as
    the tier's discounted product, so the price here and on the button drops.
    Not when editing: the discount belongs to the creation.
  */
  const [code, setCode] = useState<CreatorCode | null>(null);
  const tier = listTier ? discountedTier(listTier, code, pricing) : null;
  const discounted = tier !== null && code !== null && code.discountPercent > 0;

  /*
    The price in its parts (2026-12-01), for the summary card: what the group
    costs, what the unlimited roll adds, and a creator's discount as a line
    of its own, so the parts always lead to the sum on the button.
  */
  const groupTier = tierFor(groupSize, DEFAULT_ROLL_SIZE, pricing);
  const lines: ReceiptLine[] = [
    groupTier
      ? { label: groupWords(groupSize), value: groupTier.price }
      : { label: groupWords(groupSize), value: t('onboarding.priceFree'), tone: 'quiet' },
    rollSize === null
      ? { label: rollWords(rollSize), value: `+ ${rollAddOnPrice(pricing)}` }
      : { label: rollWords(rollSize), value: t('onboarding.priceIncluded'), tone: 'quiet' },
  ];
  if (discounted) {
    lines.push({
      label: t('onboarding.codeDiscount', { percent: code.discountPercent, code: code.code }),
      value: `− ${code.discountPercent}%`,
      tone: 'gold',
    });
  }

  function openCode() {
    requestCode({ onDone: setCode });
    router.push('/code-sheet');
  }

  /*
    Editing an existing event (`lib/event-edit.ts`): the same two questions,
    saved with `changeEventPlan()`. What the event has not paid for yet costs
    the difference, named on the button.
  */
  const edit = draft.edit ?? null;
  const [planPhase, setPlanPhase] = useState<PlanChangePhase | 'idle' | null>(null);
  const upgrade =
    edit && tier
      ? upgradeFor(edit.unlocked, tier, pricing)
      : null;

  async function savePlan() {
    if (!edit || planPhase !== null) return;
    setPlanPhase('idle');
    try {
      await changeEventPlan(edit.eventId, { maxMembers: groupSize, rollSize }, setPlanPhase);
      haptic.success();
      router.back();
    } catch (e) {
      // A dismissed store sheet is not an error: back to the choices.
      if (!(e instanceof PurchaseCancelledError)) creation.fail(messageFor(e));
      setPlanPhase(null);
    }
  }

  const { width: windowWidth } = useWindowDimensions();
  const phoneWidth = Math.min(
    RollSetup.phoneMaxWidth,
    windowWidth - 2 * Spacing.screenX - 2 * RollSetup.phoneInset
  );

  function selectGroup(next: number) {
    if (next === groupSize) return;
    // Web has no haptics engine; calling through is a no-op but noisy in logs.
    haptic.select();
    setGroupSize(next);
  }

  function selectRoll(next: RollSize) {
    if (next === rollSize) return;
    haptic.select();
    setRollSize(next);
  }

  async function handleContinue() {
    if (creation.busy) return;
    if (edit) {
      void savePlan();
      return;
    }

    // Missions start off; the host turns them on from 10.
    const chosen = { maxMembers: groupSize, rollSize, missionsPerGuest: null };
    patch(chosen);

    /*
      Narrowed from a locally merged draft rather than from `draft` itself:
      `patch` is a state update, so the value read back on this tick is still
      the old one and the event would be created with the previous answers.
    */
    const narrowed = draftToCreateEventInput({ ...draft, ...chosen });

    if (!narrowed.ok) {
      /*
        'incomplete' cannot happen from a legitimate path — 02, 03 and 04 all
        gate their own Continue — so it is reported rather than silently
        redirected. 'ended' can: the draft outlives the flow, so backgrounding
        the app on 04 and finishing an hour later can put the chosen moment in
        the past.
      */
      creation.fail(
        narrowed.problem === 'ended'
          ? t('onboarding.errorEndPassed')
          : t('onboarding.errorIncomplete'),
        narrowed.problem === 'ended' ? 'ending' : undefined
      );
      return;
    }

    /*
      Pays first when the event is a paid one, then creates. The hook owns that
      whole sequence — the store sheet, the settle backoff, and the receipt held
      across a retry so a second attempt never charges twice.
    */
    const began = Date.now();
    const event = await creation.submit({ ...narrowed.input, creatorCode: code });
    // Null means the hook's phase now explains why — including a cancelled sheet,
    // which returns to idle and says nothing.
    if (!event) return;
    setFinishing(true);

    // The event image (2026-11-21). Best effort: a failed upload must not
    // strand a created, possibly paid, event on this screen — the stock
    // fallback shows instead, and the host's choice is only lost on this try.
    if (draft.cover) await applyCover(event.id, draft.cover).catch(() => undefined);

    // When the photos show (1.3.0). Best effort too: if it fails the event keeps
    // the default — hidden until the end — which never shows more than chosen.
    if (draft.reveal && draft.reveal.mode !== 'end') {
      await setEventReveal(event.id, draft.reveal).catch(() => undefined);
    }

    // The automatic start (2026-11-28). Best effort: without it the host starts
    // the event by hand, as before. A start that is already here is not sent —
    // the server refuses a time that is not in the future.
    if (draft.startsAt && draft.startsAt.getTime() > Date.now() + START_MARGIN_MS) {
      await setEventStart(event.id, draft.startsAt).catch(() => undefined);
    }

    // Load-bearing: the draft outlives this group, so without it the next event
    // starts prefilled with this one's answers.
    reset();

    // "… is ready", for a moment (2026-11-29, the user: an animation, not a
    // loading screen). The words before it are never a flash either.
    const short = Creating.minWorkingMs - (Date.now() - began);
    if (short > 0) await new Promise((resolve) => setTimeout(resolve, short));
    setCreated(true);
    haptic.success();
    await new Promise((resolve) => setTimeout(resolve, Creating.readyHoldMs));

    // On to Your group with the QR sheet open over it (2026-11-28, the user;
    // "Your film is ready" and the full-screen 09 stood here before).
    router.replace({ pathname: '/(host)/group', params: { eventId: event.id, invite: '1' } });
  }

  return (
    <Screen transparent>
      <ScreenHeader style={styles.header} />

      {/*
        No eyebrow label, as on 04 — the artboard goes straight from the back
        button to the headline and lets the subcopy do that work.
      */}
      <Rise>
        <Display size="md" style={styles.headline}>
          {em(t('onboarding.groupHeadline'))}
        </Display>
      </Rise>

      {/*
        The densest screen in the flow, so the middle scrolls on a short device
        while the header and the CTA stay put.

        The content is centred by `justifyContent` on the container rather than by
        a `flex: 1` spacer child — inside a ScrollView a flex child grows the
        scrollable area instead of pushing against it, which buys a blank
        screenful below the last row.
      */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
        // Nothing here scrolls sideways; without this web lets a stray overflowing
        // child pan the whole view.
        horizontal={false}>
        <Animated.View entering={entering(ENTER_DELAY.group)} layout={LAYOUT}>
          <View style={styles.labelRow}>
            <Label small>{t('onboarding.groupLabel')}</Label>
            <Text style={styles.answer}>{groupWords(groupSize)}</Text>
          </View>

          <GroupSegments value={groupSize} onChange={selectGroup} />
        </Animated.View>

        <Animated.View
          entering={entering(ENTER_DELAY.roll)}
          layout={LAYOUT}
          style={styles.section}>
          <View style={styles.labelRow}>
            <Label small>{t('onboarding.rollLabel')}</Label>
            <Text style={styles.answer}>{rollWords(rollSize)}</Text>
          </View>

          {/*
            A close-up of the top of the phone: the event's picture, its name
            and the counter guests will read. Picking a roll rolls the digits.
          */}
          <View style={[styles.closeUp, { height: Math.round(phoneWidth * RollSetup.windowShare) }]}>
            <PhoneFrame width={phoneWidth}>
              <CameraMock
                look={scene.look}
                source={scene.source}
                name={scene.name}
                rollSize={rollSize}
              />
            </PhoneFrame>
            <LinearGradient
              colors={RollSetup.fade}
              style={styles.closeUpFade}
              pointerEvents="none"
            />
          </View>

          <RollChoices value={rollSize} onChange={selectRoll} style={styles.rollChoices} />
        </Animated.View>

        {/*
          What the two answers cost, in one place (2026-12-01): a line for the
          group, a line for the roll, the sum. The button repeats the sum.
        */}
        <Animated.View
          entering={entering(ENTER_DELAY.price)}
          layout={LAYOUT}
          style={styles.receipt}>
          <PlanReceipt
            lines={lines}
            totalLabel={edit ? t('onboarding.priceDue') : t('onboarding.priceTotal')}
            total={
              edit
                ? (upgrade?.price ?? t('onboarding.priceIncluded'))
                : (tier?.price ?? t('onboarding.priceFree'))
            }
            // Only when the event costs something. A free event says nothing.
            note={(edit ? upgrade : tier) ? t('onboarding.noSubscription') : null}
          />

          {/* A creator's code: asked for quietly, shown once it is in. */}
          {edit ? null : (
            <View style={styles.code}>
              {code && !discounted ? (
                <Caption color={Colors.gold}>{t('onboarding.codeAdded', { code: code.code })}</Caption>
              ) : null}
              <Pressable
                accessibilityRole="button"
                hitSlop={Spacing.md}
                disabled={creation.busy || created}
                onPress={code ? () => setCode(null) : openCode}>
                <Caption color={Colors.textDim} style={styles.codeLink}>
                  {code ? t('onboarding.codeRemove') : t('onboarding.codeLink')}
                </Caption>
              </Pressable>
            </View>
          )}
        </Animated.View>
      </ScrollView>

      {creation.phase.kind === 'error' && (
        <>
          <Caption color={Colors.gold} style={styles.note}>
            {creation.phase.message}
          </Caption>
          {creation.phase.recover === 'ending' && (
            <PillButton
              label={t('onboarding.changeEnding')}
              variant="secondary"
              onPress={() => router.replace('/(onboarding)/ending')}
              style={styles.recoverCta}
            />
          )}
        </>
      )}

      <PillButton
        label={
          edit
            ? planPhase === 'purchasing'
              ? t('onboarding.ctaOpeningStore')
              : planPhase === 'settling'
                ? t('onboarding.ctaConfirming')
                : planPhase !== null
                  ? t('onboarding.ctaWorking')
                  : upgrade
                    ? t('host.settingsPlanUpgrade', { price: upgrade.price })
                    : t('common.save')
            : ctaFor(creation.phase.kind, tier)
        }
        onPress={() => void handleContinue()}
        disabled={creation.busy || created || planPhase !== null}
        style={styles.cta}
      />

      {/* Over everything, safe areas included, while the event is made. */}
      {edit ? null : (
        <CreatingOverlay
          state={
            created
              ? 'ready'
              : finishing ||
                  creation.phase.kind === 'creating' ||
                  creation.phase.kind === 'settling'
                ? 'working'
                : null
          }
          name={scene.name}
          source={scene.source}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: PlanSetup.headerGap,
  },
  headline: {
    textAlign: 'center',
    marginBottom: PlanSetup.headlineGap,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  // A question's name on the left, its current answer on the right.
  labelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: PlanSetup.labelGap,
  },
  answer: {
    ...Typography.choice,
    fontSize: PlanSetup.answerSize,
    color: Colors.text,
  },
  section: {
    marginTop: PlanSetup.sectionGap,
  },
  // Only the top of the phone: the rest is cut off and fades into the page.
  closeUp: {
    alignItems: 'center',
    overflow: 'hidden',
  },
  closeUpFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: RollSetup.fadeHeight,
  },
  rollChoices: {
    marginTop: RollSetup.choicesTop,
  },
  receipt: {
    marginTop: PlanSetup.receiptTop,
  },
  code: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: PlanSetup.codeGap,
    marginTop: PlanSetup.codeTop,
  },
  codeLink: {
    textDecorationLine: 'underline',
  },
  cta: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.screenBottom,
  },
  note: {
    textAlign: 'center',
    marginTop: Spacing.lg,
  },
  recoverCta: {
    marginTop: Spacing.md,
  },
});
