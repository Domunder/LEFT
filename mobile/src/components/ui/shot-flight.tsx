/**
 * The photo just taken, flying into the "Your shots" tile (1.3.0, step 8).
 *
 * The whole picture, as large as the viewfinder, shrinks down into the tile
 * left of the shutter (the user, 2026-11-29, replacing a small square print
 * that appeared mid-frame) — so it is plain where the picture went and where
 * to find it. It waits until its picture is decoded (`loadWaitMs` at most),
 * so an empty frame never flies. Drawn once per shot, over everything, and it
 * never takes a touch. Not mounted under reduced motion: there the tile
 * cross-fades.
 *
 * It changes its real size, not a scale: the viewfinder is tall and the tile
 * square, and a scaled picture would be squeezed on the way.
 *
 * `from` and `to` are in the coordinates of the parent this is absolutely
 * placed in (the camera's screen, which is the window).
 */

import { Image } from 'expo-image';
import { useCallback, useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Camera } from '@/constants/theme';

const T = Camera.flight;

export type FlightRect = { x: number; y: number; width: number; height: number };

export function ShotFlight({
  uri,
  from,
  to,
  radius,
  onLanded,
}: {
  uri: string;
  from: FlightRect;
  to: FlightRect;
  /** The tile's corner radius, which the print arrives with. */
  radius: number;
  onLanded: () => void;
}) {
  const progress = useSharedValue(0);
  const opacity = useSharedValue(0);

  const landed = useRef(onLanded);
  landed.current = onLanded;
  const done = useCallback(() => landed.current(), []);

  const started = useRef(false);
  const start = useCallback(() => {
    if (started.current) return;
    started.current = true;
    opacity.value = withTiming(1, { duration: T.appearMs });
    progress.value = withDelay(
      T.holdMs,
      withSpring(1, T.spring, (finished) => {
        if (finished) scheduleOnRN(done);
      })
    );
  }, [opacity, progress, done]);

  // With or without a picture: the print never keeps the tile waiting.
  useEffect(() => {
    const timer = setTimeout(start, T.loadWaitMs);
    return () => clearTimeout(timer);
  }, [start]);

  const startRadius = T.startRadius;

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: opacity.value,
      left: from.x + p * (to.x - from.x),
      top: from.y + p * (to.y - from.y),
      width: from.width + p * (to.width - from.width),
      height: from.height + p * (to.height - from.height),
      borderRadius: startRadius + p * (radius - startRadius),
    };
  }, [from, to, radius, startRadius]);

  return (
    <Animated.View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.print, style]}>
      <Image
        source={{ uri }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        onLoad={start}
        onError={start}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  print: {
    position: 'absolute',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: T.border,
    backgroundColor: T.bg,
  },
});
