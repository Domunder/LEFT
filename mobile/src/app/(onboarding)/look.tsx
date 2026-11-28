/**
 * 03 · Onboarding — Film
 *
 * "Which film are you loading?" — the host picks one look for the whole event.
 * Every photo is developed with it, so the album reads as one roll rather than
 * as a hundred different filters, which is also what a photo book needs later.
 *
 * **Rebuilt 2026-11-28 (the user, from a reference)**, replacing the two-by-two
 * grid of cards: three sample prints stacked at the top, drawn in the chosen
 * look (`LookStack`), the looks as a row of tiles under them, and one line
 * about the chosen look. Picking a look reshuffles the stack.
 *
 * Everything is a real preview: the prints and the tiles' swatches run through
 * the same shader the camera bakes into every JPEG (`lib/look-shader.ts`).
 *
 * The ambient glow is not rendered here; it lives in (onboarding)/_layout.tsx so
 * it can travel between screens. `useGlow` just claims this screen's position.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { LookPreview } from '@/components/ui/look-preview';
import { LookStack } from '@/components/ui/look-stack';
import { PillButton } from '@/components/ui/pill-button';
import { PressScale } from '@/components/ui/press-scale';
import { Rise } from '@/components/ui/rise';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { em } from '@/components/ui/rich';
import { Body, Display } from '@/components/ui/typography';
import { DEFAULT_LOOK, OFFERED_LOOKS, type LookOption } from '@/constants/looks';
import { LookPicker as T, Spacing } from '@/constants/theme';
import { FontFamily } from '@/constants/typography';
import { t } from '@/i18n';
import type { FilmLook } from '@/lib/events';
import { haptic } from '@/lib/haptics';
import { LOOK_STAGE_PHOTOS } from '@/lib/look-images';
import { useEventEdit } from '@/lib/event-edit';
import { setEventLook } from '@/lib/events';
import { useGlow, useOnboarding, useStep } from '@/lib/onboarding-draft';

/** The tiles’ swatch: the friends’ picture, in each look (the user: people, not a landscape). */
const SWATCH = LOOK_STAGE_PHOTOS[0];

export default function LookScreen() {
  const router = useRouter();
  const { draft, patch } = useOnboarding();
  useGlow('format');
  useStep(2);

  // Preselected, so there is no empty state and Continue is always available.
  // Returning to this screen restores the earlier choice.
  const [look, setLook] = useState<FilmLook>(draft.look ?? DEFAULT_LOOK);
  /** Counts the choices made here; each one reshuffles the stack. */
  const [turn, setTurn] = useState(0);
  const [stage, setStage] = useState({ width: 0, height: 0 });

  const chosen = OFFERED_LOOKS.find((option) => option.id === look) ?? OFFERED_LOOKS[0];

  function select(next: FilmLook) {
    haptic.select();
    // The chosen look again just turns the stack, to see the other pictures in it.
    setLook(next);
    setTurn((current) => current + 1);
  }

  const { edit, saving, save } = useEventEdit();

  function handleContinue() {
    if (edit) {
      void save(() => setEventLook(edit.eventId, look));
      return;
    }
    patch({ look });
    router.push('/(onboarding)/ending');
  }

  return (
    <Screen transparent>
      <ScreenHeader style={styles.header} />

      <Rise>
        <Display size="xl" style={styles.headline}>
          {em(t('onboarding.lookHeadline'))}
        </Display>
      </Rise>

      {/* The stack takes whatever room is left between the headline and the tiles. */}
      <Rise
        index={1}
        style={styles.stage}>
        <View
          style={StyleSheet.absoluteFill}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setStage({ width, height });
          }}>
          <LookStack look={look} turn={turn} width={stage.width} height={stage.height} />
        </View>
      </Rise>

      <Rise index={2}>
        <View style={styles.tiles} accessibilityRole="radiogroup">
          {OFFERED_LOOKS.map((option) => (
            <LookTile
              key={option.id}
              option={option}
              selected={option.id === look}
              onPress={() => select(option.id)}
            />
          ))}
        </View>

        {/* Keyed on the look, so the line about it fades in afresh. */}
        <Animated.View key={look} entering={FadeIn.duration(T.blurb.fadeMs)} style={styles.blurb}>
          <Body small style={styles.blurbText}>
            {t(chosen.blurbKey)}
          </Body>
        </Animated.View>
      </Rise>

      <PillButton
        label={edit ? t('common.save') : t('common.continue')}
        icon={edit ? undefined : 'arrow-right'}
        onPress={handleContinue}
        disabled={saving}
        style={styles.cta}
      />
    </Screen>
  );
}

type LookTileProps = {
  option: LookOption;
  selected: boolean;
  onPress: () => void;
};

/** One look: a small swatch of the sample photo in it, and its name. */
function LookTile({ option, selected, onPress }: LookTileProps) {
  const state = selected ? 1 : 0;
  return (
    <PressScale
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${option.name}. ${t(option.blurbKey)}`}
      onPress={onPress}
      style={[
        styles.tile,
        { backgroundColor: T.tiles.bg[state], borderColor: T.tiles.border[state] },
      ]}>
      <View style={styles.swatch}>
        <LookPreview look={option.id} source={SWATCH} />
      </View>
      <Text
        style={[styles.tileLabel, { color: T.tiles.label[state] }]}
        numberOfLines={1}
        adjustsFontSizeToFit>
        {option.name}
      </Text>
    </PressScale>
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
  stage: {
    flex: 1,
  },
  tiles: {
    flexDirection: 'row',
    gap: T.tiles.gap,
    marginTop: T.tiles.top,
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: T.tiles.paddingY,
    paddingHorizontal: T.tiles.paddingX,
    borderRadius: T.tiles.radius,
    borderWidth: 1,
  },
  swatch: {
    width: T.tiles.swatch,
    height: T.tiles.swatch,
    borderRadius: T.tiles.swatchRadius,
    overflow: 'hidden',
    marginBottom: T.tiles.labelGap,
  },
  tileLabel: {
    fontFamily: FontFamily.medium,
    fontSize: T.tiles.labelSize,
  },
  blurb: {
    marginTop: T.blurb.top,
    minHeight: T.blurb.minHeight,
    justifyContent: 'center',
  },
  blurbText: {
    textAlign: 'center',
  },
  cta: {
    marginTop: Spacing.lg,
    marginBottom: Spacing.screenBottom,
  },
});
