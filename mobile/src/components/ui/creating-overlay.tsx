/**
 * 05.1 while the event is being made (2026-11-29, the user, after ONCE's
 * "Creating your film…": "such an animation instead of a blocking loading
 * screen").
 *
 * The choices stay where they are and go dark; a warm light rises from the
 * bottom edge and breathes while the server works; the words stand in the
 * middle. When the event exists the light swells once, the words become the
 * event's name and "is ready", and the screen moves on.
 *
 * RN cannot draw a radial gradient: the light is two linear ones, a tall soft
 * one and a brighter band at the very edge.
 *
 * Reduced motion: nothing travels or breathes, the layers fade.
 */

import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { em } from '@/components/ui/rich';
import { Body, Display } from '@/components/ui/typography';
import { Colors, Creating as T, Spacing } from '@/constants/theme';
import { t } from '@/i18n';

export type CreatingState = 'working' | 'ready' | null;

export function CreatingOverlay({ state, name }: { state: CreatingState; name: string }) {
  const reducedMotion = useReducedMotion();
  const shown = useSharedValue(0);
  /** 0 below the edge, 1 risen. */
  const rise = useSharedValue(0);
  const breath = useSharedValue(0);
  /** The one swell when the event is there. */
  const swell = useSharedValue(0);

  useEffect(() => {
    if (state === null) {
      shown.value = withTiming(0, { duration: T.fadeMs });
      rise.value = withTiming(0, { duration: T.fadeMs });
      cancelAnimation(breath);
      swell.value = 0;
      return;
    }
    shown.value = withTiming(1, { duration: T.fadeMs });
    if (reducedMotion) {
      rise.value = withTiming(1, { duration: T.fadeMs });
      return;
    }
    rise.value = withSpring(1, T.rise);
    if (state === 'working') {
      breath.value = withRepeat(
        withTiming(1, { duration: T.breathMs, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    } else {
      cancelAnimation(breath);
      breath.value = withTiming(1, { duration: T.fadeMs });
      swell.value = withSequence(withSpring(1, T.swell), withSpring(T.swellRest, T.swell));
    }
    // Shared values are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, reducedMotion]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: shown.value }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: T.glow.minOpacity + (1 - T.glow.minOpacity) * breath.value,
    transform: [
      { translateY: `${(1 - rise.value) * 100}%` },
      { scaleY: 1 + T.glow.breathScale * breath.value + T.glow.swellScale * swell.value },
    ],
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, rootStyle]}
      pointerEvents={state === null ? 'none' : 'auto'}
      accessibilityViewIsModal={state !== null}
      accessibilityLiveRegion="polite">
      <View style={[StyleSheet.absoluteFill, styles.scrim]} />

      <Animated.View style={[styles.glow, glowStyle]} pointerEvents="none">
        <LinearGradient
          colors={T.glow.colors}
          locations={T.glow.locations}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient colors={T.glow.edgeColors} style={styles.edge} />
      </Animated.View>

      <View style={styles.center} pointerEvents="none">
        {state === 'ready' ? (
          <Animated.View key="ready" entering={FadeIn.duration(T.wordsMs)} style={styles.words}>
            <Display size="md" style={styles.text}>
              {em(t('onboarding.createdHeadline', { name }))}
            </Display>
            <Body small color={Colors.textDim} style={styles.sub}>
              {t('onboarding.createdBody')}
            </Body>
          </Animated.View>
        ) : state === 'working' ? (
          <Animated.View
            key="working"
            entering={FadeIn.duration(T.wordsMs)}
            exiting={FadeOut.duration(T.fadeMs)}
            style={styles.words}>
            <Display size="md" style={styles.text}>
              {em(t('onboarding.creatingHeadline'))}
            </Display>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: T.scrim,
  },
  glow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: T.glow.height,
    transformOrigin: 'bottom',
  },
  edge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: T.glow.edgeHeight,
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.screenX,
  },
  words: {
    position: 'absolute',
    left: Spacing.screenX,
    right: Spacing.screenX,
    alignItems: 'center',
  },
  text: {
    textAlign: 'center',
  },
  sub: {
    textAlign: 'center',
    marginTop: T.subGap,
  },
});
