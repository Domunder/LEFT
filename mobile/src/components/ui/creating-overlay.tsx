/**
 * 05.1 while the event is being made (2026-11-29, the user; third version —
 * a full-screen light, flying prints and film grain were built and thrown
 * out the same day: "cheap", "static", "all over the screen").
 *
 * One object: the choices leave, a single print with the event's picture
 * rises to the middle and develops out of grey while the server works,
 * turning a little in space. When the event exists the print settles —
 * straight, still, a small lift — and then slides away downwards, where the
 * invite sheet with the QR code comes up. (It turned over to show the QR code
 * for a day; a code that is gone again before anyone could scan it made no
 * sense — the user, 2026-11-29.)
 *
 * Reduced motion: the print fades in, nothing floats or drops.
 */

import { Image, type ImageProps } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { em } from "@/components/ui/rich";
import { SmoothEdges } from "@/components/ui/smooth-edges";
import { Body, Display } from "@/components/ui/typography";
import { Colors, Creating as T, Spacing } from "@/constants/theme";
import { Typography } from "@/constants/typography";
import { t } from "@/i18n";

const LOGO = require("@/assets/images/left-logo.png");

export type CreatingState = "working" | "ready" | null;

type Source = ImageProps["source"];

export function CreatingOverlay({
  state,
  name,
  source,
}: {
  state: CreatingState;
  name: string;
  /** The event's picture: what the print shows. */
  source?: Source;
}) {
  const reducedMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const shown = useSharedValue(0);
  /** 0 below the screen, 1 in the middle. */
  const rise = useSharedValue(0);
  /** 1 grey, 0 developed. */
  const fog = useSharedValue(1);
  /** A slow sway, -1…1. */
  const float = useSharedValue(0);
  /** The slower turn in space, 0…1. */
  const turn = useSharedValue(0.5);
  /** The band of light's way across the picture, 0…1. */
  const sheen = useSharedValue(0);
  /** 0 waiting, 1 done: still, straight, a little closer. */
  const settle = useSharedValue(0);
  /** 0 in place, 1 gone downwards, towards the sheet. */
  const drop = useSharedValue(0);

  const printWidth = Math.min(
    T.print.maxWidth,
    Math.round(width * T.print.width),
  );
  const border = Math.round(printWidth * T.print.border);
  const photo = printWidth - 2 * border;
  const printHeight = border + photo + Math.round(printWidth * T.print.foot);

  useEffect(() => {
    if (state === null) {
      shown.value = withTiming(0, { duration: T.fadeMs });
      cancelAnimation(float);
      cancelAnimation(turn);
      cancelAnimation(sheen);
      turn.value = 0.5;
      sheen.value = 0;
      rise.value = 0;
      fog.value = 1;
      settle.value = 0;
      drop.value = 0;
      return;
    }
    shown.value = withTiming(1, { duration: T.fadeMs });
    if (state === "working") {
      fog.value = withDelay(
        T.develop.delayMs,
        withTiming(0, {
          duration: T.develop.ms,
          easing: Easing.out(Easing.quad),
        }),
      );
      if (reducedMotion) {
        rise.value = withTiming(1, { duration: T.fadeMs });
        return;
      }
      rise.value = withSpring(1, T.rise);
      float.value = withRepeat(
        withTiming(1, {
          duration: T.float.ms,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      );
      turn.value = withRepeat(
        withTiming(1, {
          duration: T.turn.ms,
          easing: Easing.inOut(Easing.sin),
        }),
        -1,
        true,
      );
      sheen.value = withDelay(
        T.develop.delayMs,
        withRepeat(
          withSequence(
            withTiming(1, {
              duration: T.sheen.ms,
              easing: Easing.inOut(Easing.quad),
            }),
            withTiming(1, { duration: T.sheen.pauseMs }),
            withTiming(0, { duration: 0 }),
          ),
          -1,
          false,
        ),
      );
      return;
    }
    // Ready: whatever is left of the grey goes, the print comes to rest, then leaves.
    rise.value = reducedMotion
      ? withTiming(1, { duration: T.fadeMs })
      : withSpring(1, T.rise);
    fog.value = withTiming(0, { duration: T.fadeMs });
    cancelAnimation(sheen);
    sheen.value = 0;
    settle.value = reducedMotion ? 1 : withSpring(1, T.settle);
    if (!reducedMotion) {
      drop.value = withDelay(
        T.drop.afterMs,
        withTiming(1, { duration: T.drop.ms, easing: Easing.in(Easing.cubic) }),
      );
    }
    // Shared values are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, reducedMotion]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: shown.value }));

  const printStyle = useAnimatedStyle(() => {
    // The sway and the tilt go as the print comes to rest.
    const done = Math.min(1, Math.max(0, settle.value));
    const calm = 1 - done;
    const sway = (float.value * 2 - 1) * calm;
    const around = (turn.value * 2 - 1) * calm;
    return {
      opacity: reducedMotion ? rise.value : 1,
      transform: [
        {
          translateY:
            (1 - rise.value) * height * T.print.from +
            sway * T.float.travel +
            drop.value * height,
        },
        { perspective: T.perspective },
        { rotateY: `${around * T.turn.y}deg` },
        { rotateX: `${-sway * T.turn.x}deg` },
        { rotate: `${(T.print.tilt + sway * T.float.turn) * calm}deg` },
        // A small lift as it settles, overshooting a touch on the spring.
        { scale: 1 + T.settleScale * settle.value },
      ],
    };
  });

  const fogStyle = useAnimatedStyle(() => ({ opacity: fog.value }));
  const sheenStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          -photo * T.sheen.width * 1.4 +
          photo * (1 + T.sheen.width * 2.8) * sheen.value,
      },
      { rotate: `${T.sheen.angle}deg` },
    ],
  }));
  const wordsStyle = useAnimatedStyle(() => ({ opacity: 1 - drop.value }));

  const face = [
    styles.face,
    {
      width: printWidth,
      height: printHeight,
      padding: border,
      borderRadius: T.print.radius,
    },
  ];

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, rootStyle]}
      pointerEvents={state === null ? "none" : "auto"}
      accessibilityViewIsModal={state !== null}
      accessibilityLiveRegion="polite"
    >
      <View style={[StyleSheet.absoluteFill, styles.scrim]} />

      <Image
        source={LOGO}
        style={[styles.logo, { top: insets.top + T.logo.top }]}
        accessible={false}
      />

      {state !== null ? (
        <View style={styles.center} pointerEvents="none">
          <Animated.View
            style={[
              { width: printWidth, height: printHeight },
              T.print.shadow,
              printStyle,
            ]}
          >
            {/* Smooth edges while it turns: the paper is drawn inside the bitmap. */}
            <SmoothEdges>
              {/* The event's picture, developing. */}
              <View style={face}>
                <View style={[styles.photo, { width: photo, height: photo }]}>
                  {source ? (
                    <Image
                      source={source}
                      contentFit="cover"
                      style={StyleSheet.absoluteFill}
                    />
                  ) : null}
                  <Animated.View
                    style={[StyleSheet.absoluteFill, styles.fog, fogStyle]}
                  />
                  {reducedMotion ? null : (
                    <Animated.View
                      style={[
                        styles.sheen,
                        { width: photo * T.sheen.width },
                        sheenStyle,
                      ]}
                    >
                      <LinearGradient
                        colors={T.sheen.colors}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={StyleSheet.absoluteFill}
                      />
                    </Animated.View>
                  )}
                </View>
              </View>
            </SmoothEdges>
          </Animated.View>

          <Animated.View style={[styles.words, wordsStyle]}>
            {state === "ready" ? (
              <Animated.View key="ready" entering={FadeIn.duration(T.wordsMs)}>
                <Display size="xxs" style={styles.text}>
                  {em(t("onboarding.createdHeadline", { name }))}
                </Display>
                <Body small color={Colors.textDim} style={styles.sub}>
                  {t("onboarding.createdBody")}
                </Body>
              </Animated.View>
            ) : (
              <Animated.View
                key="working"
                entering={FadeIn.duration(T.wordsMs)}
                exiting={FadeOut.duration(T.fadeMs)}
              >
                <View style={styles.working}>
                  <Animated.Text style={styles.workingText}>
                    {t("onboarding.creatingShort")}
                  </Animated.Text>
                  {reducedMotion ? null : (
                    <View style={styles.dots}>
                      {[0, 1, 2].map((i) => (
                        <Dot key={i} index={i} />
                      ))}
                    </View>
                  )}
                </View>
              </Animated.View>
            )}
          </Animated.View>
        </View>
      ) : null}
    </Animated.View>
  );
}

/** One of the three running dots. */
function Dot({ index }: { index: number }) {
  const on = useSharedValue<number>(T.dots.low);

  useEffect(() => {
    on.value = withDelay(
      index * (T.dots.ms / 2),
      withRepeat(
        withSequence(
          withTiming(1, { duration: T.dots.ms }),
          withTiming(T.dots.low, { duration: T.dots.ms }),
          withTiming(T.dots.low, { duration: T.dots.ms / 2 }),
        ),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(on);
  }, [index, on]);

  const style = useAnimatedStyle(() => ({ opacity: on.value }));
  return <Animated.View style={[styles.dot, style]} />;
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: T.scrim,
  },
  logo: {
    position: "absolute",
    right: Spacing.screenX,
    width: T.logo.size,
    height: T.logo.size,
    opacity: T.logo.opacity,
  },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.screenX,
  },
  face: {
    position: "absolute",
    left: 0,
    top: 0,
    backgroundColor: T.print.paper,
  },
  fog: {
    backgroundColor: T.print.fog,
  },
  photo: {
    overflow: "hidden",
  },
  sheen: {
    position: "absolute",
    top: "-25%",
    bottom: "-25%",
    left: 0,
  },
  working: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  workingText: {
    ...Typography.displayItalic,
    fontSize: Typography.titleMd.fontSize,
    color: Colors.text,
  },
  dots: {
    flexDirection: "row",
    gap: T.dots.gap,
    marginLeft: T.dots.left,
  },
  dot: {
    width: T.dots.size,
    height: T.dots.size,
    borderRadius: T.dots.size / 2,
    backgroundColor: Colors.text,
  },
  words: {
    marginTop: T.wordsGap,
    minHeight: T.wordsHeight,
    alignSelf: "stretch",
  },
  text: {
    textAlign: "center",
  },
  sub: {
    textAlign: "center",
    marginTop: T.subGap,
  },
});
