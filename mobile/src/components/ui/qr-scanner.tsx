/**
 * 08's QR scanner — a full-screen viewfinder that reads a host's invite code.
 *
 * The user asked for "the phone's camera" here. No app can launch the system
 * Camera app, and a scan there would open the link in a browser rather than
 * handing anything back, so this is the in-app equivalent: the same full-bleed
 * viewfinder, returning the code directly to the join flow.
 *
 * Only accepts LEFT invite URLs. A QR pointing anywhere else is ignored rather
 * than rejected loudly — pointing a viewfinder around a room hits plenty of
 * codes that were never meant for this, and an error toast for each would be
 * noise.
 *
 * **08 opens straight into it** (2026-11-21, the user: on the old sheet it was
 * not clear the QR card could be tapped). A line says what to point at.
 *
 * **Redrawn 2026-11-29 (the user: "a little more fancy").** The picture is
 * dimmed around a clear square; four corner brackets — the landing's
 * viewfinder marks — breathe around it (a travelling line of light and the "Got a link
 * instead?" note at the bottom were removed the same day — the user). When a LEFT code is read, the brackets close in on a spring, a check
 * appears with a success haptic, and only then does the screen move on. A
 * light button under the window switches the torch, for a code on a dark
 * table. Plain translucent views only: `mixBlendMode` over a camera preview
 * paints over the picture on iOS. Reduced motion: nothing breathes or travels.
 *
 * **No black second while the camera starts** (2026-11-21, the user). The
 * screen is a transparent modal: until the camera reports ready, the screen
 * underneath shows through a dark scrim, and the camera fades in over it.
 * While the permission is still being read, nothing asks for it yet.
 */

import { Feather } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useCallback, useEffect, useRef, useState } from 'react';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { em } from '@/components/ui/rich';
import { Body, Display } from '@/components/ui/typography';
import { Glass, GlassButton } from '@/components/ui/glass';
import { PillButton } from '@/components/ui/pill-button';
import { Colors, JoinSheet, Spacing, Springs } from '@/constants/theme';
import { t } from '@/i18n';
import { haptic } from '@/lib/haptics';
import { parseInviteUrl } from '@/lib/invite';

const T = JoinSheet.scanner;

type QrScannerProps = {
  /** Handed the invite code from a scanned LEFT link. */
  onScan: (code: string) => void;
  onClose: () => void;
};

export function QrScanner({ onScan, onClose }: QrScannerProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  /*
    The camera fires this continuously while a code is in frame — several times a
    second, all with the same value. Without the latch the first scan navigates
    and the next dozen fire against an unmounting screen.
  */
  const handled = useRef(false);
  const [found, setFound] = useState(false);
  const [torch, setTorch] = useState(false);

  const ready = useSharedValue(0);
  const cameraStyle = useAnimatedStyle(() => ({ opacity: ready.value }));

  // --- the window ---------------------------------------------------------

  const size = Math.round(width * T.window.share);
  const left = (width - size) / 2;
  const top = Math.round((height - size) / 2 - height * T.window.lift);
  // One view with a very wide border: a rounded hole in the dimming.
  const edge = Math.max(width, height);

  /** The brackets' scale: breathing, then closing in on a code. */
  const grip = useSharedValue(1);
  const badge = useSharedValue(0);

  const granted = permission?.granted === true;
  useEffect(() => {
    if (!granted || reduceMotion || found) return;
    grip.value = withRepeat(
      withTiming(T.bracket.breatheScale, {
        duration: T.bracket.breatheMs,
        easing: Easing.inOut(Easing.quad),
      }),
      -1,
      true
    );
    return () => {
      cancelAnimation(grip);
    };
  }, [granted, reduceMotion, found, grip]);

  const moveOn = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (moveOn.current) clearTimeout(moveOn.current);
    },
    []
  );

  const handleScan = useCallback(
    ({ data }: { data: string }) => {
      if (handled.current) return;

      const code = parseInviteUrl(data);
      if (!code) return; // Not one of ours. Keep looking.

      handled.current = true;
      // The answer first — brackets, check and haptic on the same frame — and
      // the next screen a beat later, so it is seen that the code was read.
      setFound(true);
      haptic.success();
      grip.value = reduceMotion ? 1 : withSpring(T.bracket.foundScale, Springs.press);
      badge.value = withTiming(1, { duration: T.found.fadeMs });
      moveOn.current = setTimeout(() => onScan(code), T.found.holdMs);
    },
    [onScan, grip, badge, reduceMotion]
  );

  const bracketsStyle = useAnimatedStyle(() => ({ transform: [{ scale: grip.value }] }));
  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badge.value,
    transform: [{ scale: 0.8 + 0.2 * badge.value }],
  }));

  const outer = size + 2 * T.bracket.outset;

  return (
    <View style={styles.root}>
      <View style={styles.scrim} pointerEvents="none" />

      {permission === null ? null : granted ? (
        <Animated.View style={[StyleSheet.absoluteFill, cameraStyle]}>
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={handleScan}
            onCameraReady={() => {
              ready.value = withTiming(1, { duration: T.cameraFadeMs });
            }}
          />
          {/* The picture dimmed, but for the window. */}
          <View
            pointerEvents="none"
            style={[
              styles.dim,
              {
                left: left - edge,
                top: top - edge,
                width: size + 2 * edge,
                height: size + 2 * edge,
                borderWidth: edge,
                borderRadius: edge + T.window.radius,
              },
            ]}
          />
        </Animated.View>
      ) : (
        <View style={styles.prompt}>
          <Display size="xs">{em(t('guest.scanPermissionHeadline'))}</Display>
          <Body small>
            {permission?.canAskAgain === false
              ? t('guest.scanCameraOff')
              : t('guest.scanPermissionBody')}
          </Body>
          {permission?.canAskAgain !== false ? (
            <PillButton label={t('guest.scanAllow')} onPress={() => void requestPermission()} />
          ) : null}
        </View>
      )}

      {granted ? (
        <>
          {/* The brackets, a little outside the window's edge. */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.brackets,
              {
                left: left - T.bracket.outset,
                top: top - T.bracket.outset,
                width: outer,
                height: outer,
              },
              bracketsStyle,
            ]}>
            <View style={[styles.bracket, styles.topLeft]} />
            <View style={[styles.bracket, styles.topRight]} />
            <View style={[styles.bracket, styles.bottomLeft]} />
            <View style={[styles.bracket, styles.bottomRight]} />

            {/* Glass never fades itself: the wrapper does. */}
            <Animated.View style={badgeStyle} accessibilityLiveRegion="polite">
              {found ? (
                <Glass radius={T.found.size / 2} style={styles.badge}>
                  <Feather
                    name="check"
                    size={T.found.icon}
                    color={Colors.text}
                    accessibilityLabel={t('guest.scanFound')}
                  />
                </Glass>
              ) : null}
            </Animated.View>
          </Animated.View>

          <View
            style={[styles.title, { bottom: height - top + T.titleGap }]}
            pointerEvents="none">
            <Display size="sm" style={styles.centered}>
              {em(t('guest.scanHeadline'))}
            </Display>
          </View>

          <View style={[styles.torch, { top: top + size + T.torchGap }]} pointerEvents="box-none">
            <GlassButton
              icon={torch ? 'zap' : 'zap-off'}
              accessibilityLabel={t(torch ? 'guest.scanTorchOff' : 'guest.scanTorchOn')}
              onPress={() => {
                haptic.select();
                setTorch((on) => !on);
              }}
            />
          </View>
        </>
      ) : null}

      <View style={[styles.close, { top: insets.top + Spacing.sm }]}>
        <GlassButton icon="x" accessibilityLabel={t('guest.scanClose')} onPress={onClose} />
      </View>
    </View>
  );
}

const corner = {
  position: 'absolute',
  width: T.bracket.length,
  height: T.bracket.length,
  borderColor: T.bracket.color,
} as const;

const styles = StyleSheet.create({
  // Transparent: the screen below shows through until the camera is ready.
  root: {
    ...StyleSheet.absoluteFill,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: T.scrim,
  },
  prompt: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.screenX,
    gap: Spacing.md,
  },
  dim: {
    position: 'absolute',
    borderColor: T.window.dim,
  },
  brackets: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bracket: corner,
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: T.bracket.width,
    borderLeftWidth: T.bracket.width,
    borderTopLeftRadius: T.window.radius + T.bracket.outset,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: T.bracket.width,
    borderRightWidth: T.bracket.width,
    borderTopRightRadius: T.window.radius + T.bracket.outset,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: T.bracket.width,
    borderLeftWidth: T.bracket.width,
    borderBottomLeftRadius: T.window.radius + T.bracket.outset,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: T.bracket.width,
    borderRightWidth: T.bracket.width,
    borderBottomRightRadius: T.window.radius + T.bracket.outset,
  },
  badge: {
    width: T.found.size,
    height: T.found.size,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    position: 'absolute',
    right: Spacing.screenX,
  },
  title: {
    position: 'absolute',
    left: Spacing.screenX,
    right: Spacing.screenX,
  },
  centered: {
    textAlign: 'center',
  },
  torch: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
