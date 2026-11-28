/**
 * The invitation designer (1.3.0, the user) — the host sees their invitation
 * inside an iPhone, as a guest will get it, and changes its picture.
 *
 * Replaces the event image picker with its row of stock pictures: there is one
 * default image now, and the host's own photo. (A moment created earlier with
 * another stock picture keeps it until the host changes it.)
 *
 * **Laid out 2026-11-28 (the user, from a reference):** the phone stands in a
 * panel, and under it, side by side, the two things to do — "Change cover"
 * and "Preview". There is no way back to the default picture (the user
 * removed "Use default image" the same day).
 *
 * Controlled: the parent holds the choice. Used by the creation step and by the
 * host's "Change image" (`(host)/cover`).
 */

import { useEffect, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Modal, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CircleIconButton } from './circle-back-button';
import { InviteCardPreview, type InviteContent } from './invite-card';
import { PhoneFrame, phoneWidthFor } from './phone-frame';
import { PressScale } from './press-scale';
import { Colors, InviteCard as T, Motion, Radii } from '@/constants/theme';
import { FontFamily } from '@/constants/typography';
import { t } from '@/i18n';
import { getSession, resolveDisplayName } from '@/lib/auth';
import { choiceSource, type CoverChoice } from '@/lib/event-cover';
import type { FilmLook, RevealChoice } from '@/lib/events';
import { haptic } from '@/lib/haptics';
import { canImport, pickOnePhoto } from '@/lib/import-photos';

const D = T.designer;

type InviteDesignerProps = {
  look: FilmLook;
  name: string;
  endsAt: Date;
  /** Only known during creation. */
  startsAt?: Date | null;
  /** Left out while the roll is not chosen yet (creation asks for it later). */
  rollSize?: number | null;
  developed?: boolean;
  reveal?: RevealChoice | null;
  choice: CoverChoice;
  onChange: (next: CoverChoice) => void;
};

export function InviteDesigner({
  look,
  name,
  endsAt,
  startsAt,
  rollSize,
  developed,
  reveal,
  choice,
  onChange,
}: InviteDesignerProps) {
  const insets = useSafeAreaInsets();
  const [area, setArea] = useState({ width: 0, height: 0 });
  const [previewing, setPreviewing] = useState(false);

  // The host is whoever is designing: their own name is the one on the card.
  const [hostName, setHostName] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getSession()
      .then((session) => {
        const mine = session?.user ? resolveDisplayName(session.user) : null;
        if (!cancelled && mine) setHostName(mine);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const content: InviteContent = {
    look,
    source: choiceSource(choice),
    name,
    hostName,
    endsAt,
    startsAt,
    rollSize,
    developed,
    reveal,
  };

  // As large as the room allows, never wider than the token.
  const phoneWidth = Math.floor(
    Math.min(
      D.maxPhoneWidth,
      area.width,
      phoneWidthFor(Math.max(0, area.height - 2 * D.phonePaddingY)),
    ),
  );

  async function changeImage() {
    const uri = await pickOnePhoto().catch(() => null);
    if (!uri) return;
    haptic.select();
    onChange({ kind: 'upload', uri });
  }

  return (
    <>
      <View style={styles.panel}>
        <View
          style={styles.area}
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setArea({ width, height });
          }}>
          {phoneWidth > 0 ? (
            <Animated.View entering={FadeIn.duration(Motion.duration)}>
              <PressScale
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.invitePreviewA11y')}
                onPress={() => setPreviewing(true)}>
                <PhoneFrame width={phoneWidth}>
                  <InviteCardPreview {...content} />
                </PhoneFrame>
              </PressScale>
            </Animated.View>
          ) : null}
        </View>

        <View style={styles.actions}>
          {/* Without a picker in this build there is nothing to change: preview only. */}
          {canImport() ? (
            <Action
              icon="image"
              label={t('onboarding.inviteChangeImage')}
              onPress={() => void changeImage()}
            />
          ) : null}
          <Action
            icon="eye"
            label={t('onboarding.invitePreview')}
            onPress={() => setPreviewing(true)}
          />
        </View>
      </View>

      <Modal
        visible={previewing}
        animationType="fade"
        presentationStyle="fullScreen"
        statusBarTranslucent
        onRequestClose={() => setPreviewing(false)}>
        <View style={styles.preview}>
          <InviteCardPreview {...content} />
          <View
            style={[
              styles.close,
              { top: insets.top + T.preview.closeInset, right: T.preview.closeInset },
            ]}>
            <CircleIconButton
              glass
              icon="x"
              accessibilityLabel={t('common.close')}
              onPress={() => setPreviewing(false)}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

type ActionProps = {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
};

/** One of the two buttons under the phone: equal halves of the row. */
function Action({ icon, label, onPress }: ActionProps) {
  return (
    <PressScale accessibilityRole="button" onPress={onPress} style={styles.action}>
      <Feather name={icon} size={D.actions.icon} color={Colors.text} />
      <Text style={styles.actionLabel} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    marginTop: D.panel.top,
    marginBottom: D.panel.bottom,
    padding: D.panel.padding,
    borderRadius: D.panel.radius,
    borderWidth: 1,
    borderColor: D.panel.border,
    backgroundColor: D.panel.bg,
  },
  area: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: D.actions.gap,
    marginTop: D.actions.top,
  },
  action: {
    flex: 1,
    height: D.actions.height,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: D.actions.iconGap,
    paddingHorizontal: D.actions.gap,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: D.actions.border,
    backgroundColor: D.actions.bg,
  },
  actionLabel: {
    flexShrink: 1,
    fontFamily: FontFamily.medium,
    fontSize: D.actions.labelSize,
    color: Colors.text,
  },
  preview: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  close: {
    position: 'absolute',
  },
});
