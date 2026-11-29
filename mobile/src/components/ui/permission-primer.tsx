/**
 * The screen in front of a system permission dialog (1.3.0, 2026-11-29, the
 * user, from a reference): what LEFT wants and why, shown on an iPhone, and
 * one button that raises the system's own dialog.
 *
 * iOS shows that dialog once per install. Asking here first means a "Not now"
 * costs nothing — the dialog is still unused — and a yes is given knowing what
 * it is for.
 *
 * The children are the phone's display, laid out on `PHONE_CANVAS` like every
 * `PhoneFrame`. The phone's lower part runs into the page under a gradient,
 * as on Landing.
 */

import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CircleIconButton } from '@/components/ui/circle-back-button';
import { PhoneFrame } from '@/components/ui/phone-frame';
import { PillButton } from '@/components/ui/pill-button';
import { em } from '@/components/ui/rich';
import { Screen } from '@/components/ui/screen';
import { Body, Display } from '@/components/ui/typography';
import { Colors, PermissionPrimer as T } from '@/constants/theme';
import { Typography } from '@/constants/typography';

type PermissionPrimerProps = PropsWithChildren<{
  /** With `*asterisks*` around the italic run. */
  headline: string;
  body: string;
  allowLabel: string;
  allowIcon: React.ComponentProps<typeof Feather>['name'];
  /** The system dialog is up, or its answer is being stored. */
  busy?: boolean;
  onAllow: () => void;
  /** The quiet way out under the button. Without it the screen has `onClose`. */
  laterLabel?: string;
  onLater?: () => void;
  /** A close button top left, with its spoken label. */
  closeLabel?: string;
  onClose?: () => void;
  /** Drawn over the stage at real size, wider than the phone: what stands out of the display. */
  overlay?: React.ReactNode;
}>;

export function PermissionPrimer({
  headline,
  body,
  allowLabel,
  allowIcon,
  busy = false,
  onAllow,
  laterLabel,
  onLater,
  closeLabel,
  onClose,
  overlay,
  children,
}: PermissionPrimerProps) {
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const phoneWidth = Math.min(T.phoneMaxWidth, Math.round(stage.width * T.phoneShare));

  return (
    <Screen>
      <View style={styles.header}>
        {onClose && closeLabel ? (
          <CircleIconButton glass icon="x" accessibilityLabel={closeLabel} onPress={onClose} />
        ) : null}
      </View>

      <Display size="md" style={styles.centered}>
        {em(headline)}
      </Display>
      <Body small style={[styles.centered, styles.body]}>
        {body}
      </Body>

      <View
        style={styles.stage}
        // A picture of the request, not content: a reader gets the text above.
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setStage({ width, height });
        }}>
        {stage.width > 0 ? (
          <>
            <PhoneFrame width={phoneWidth}>{children}</PhoneFrame>
            <LinearGradient
              colors={T.fade.colors}
              locations={T.fade.locations}
              style={[styles.fade, { height: stage.height * T.fade.share }]}
            />
            {overlay ? (
              <View
                style={[
                  styles.overlay,
                  {
                    top: phoneWidth * T.overlayAt,
                    width: Math.min(stage.width, Math.round(phoneWidth * T.overlayWidth)),
                  },
                ]}>
                {overlay}
              </View>
            ) : null}
          </>
        ) : null}
      </View>

      <PillButton label={allowLabel} icon={allowIcon} disabled={busy} onPress={onAllow} />
      {laterLabel && onLater ? (
        <Pressable
          accessibilityRole="button"
          disabled={busy}
          hitSlop={T.later.hitSlop}
          style={styles.later}
          onPress={onLater}>
          <Text style={styles.laterLabel}>{laterLabel}</Text>
        </Pressable>
      ) : (
        <View style={styles.noLater} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Kept at the button's height when there is none, so the headline stands
  // at the same place on both screens.
  header: {
    height: T.headerHeight,
    justifyContent: 'center',
    marginBottom: T.headerGap,
  },
  centered: {
    textAlign: 'center',
  },
  body: {
    marginTop: T.bodyTop,
    paddingHorizontal: T.bodyInset,
  },
  // The phone stands at the top and is cut off by the stage's lower edge.
  stage: {
    flex: 1,
    alignItems: 'center',
    overflow: 'hidden',
    marginTop: T.stageTop,
    marginBottom: T.stageBottom,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlay: {
    position: 'absolute',
    alignSelf: 'center',
  },
  later: {
    alignSelf: 'center',
    paddingVertical: T.later.paddingY,
    marginTop: T.later.top,
  },
  laterLabel: {
    ...Typography.settingsRow,
    color: Colors.textDim,
  },
  noLater: {
    height: T.later.top,
  },
});
