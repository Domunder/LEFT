/**
 * The invite — the QR code, the link, Share and Save — in **a native iOS
 * sheet** (2026-11-28, the user; it replaces the full screen 09,
 * `(host)/invite`, everywhere). Root route `invite-sheet`
 * (`presentation: 'formSheet'`, as tall as its content, with a grabber — set
 * in the root layout): swipe down or tap outside closes it.
 *
 * Opened by 10 right after an event was created and from its QR button, by
 * the camera's invite tile and by 12's QR button. Any member may invite:
 * members can read their event's `invite_code` (RLS).
 *
 * The only place an invite code is surfaced. Two ways out of it, both the
 * same URL: the system share sheet, and the code saved as a picture. A third,
 * quieter one since 2026-11-30: "Print an invitation card" opens the
 * website's card maker (leftmoment.com/card) in the browser with this event's
 * code filled in.
 *
 * No `flex: 1` on the root: the sheet measures this view to size itself.
 * `collapsable={false}` keeps the plain views from being flattened away
 * (see `time-sheet.tsx`).
 */

import { Feather } from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { Glass } from '@/components/ui/glass';
import { PressScale } from '@/components/ui/press-scale';
import { QrCode, QrCodePlaceholder } from '@/components/ui/qr-code';
import { em } from '@/components/ui/rich';
import { Display, Label } from '@/components/ui/typography';
import { Colors, InviteSheet as T, Press, Spacing } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';
import { getEvent, listMyEvents, type Event } from '@/lib/events';
import { cardMakerUrl, inviteMessage, inviteUrl } from '@/lib/invite';

type LoadState = { kind: 'loading' } | { kind: 'ready'; event: Event } | { kind: 'error' };

/** What the last "Save QR" attempt did, shown under the buttons. */
type SaveState = { kind: 'idle' | 'saving' } | { kind: 'done' | 'failed'; message: string };

export default function InviteSheetScreen() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [sharing, setSharing] = useState(false);
  const [save, setSave] = useState<SaveState>({ kind: 'idle' });

  // Captured rather than the whole sheet, so a saved QR is the code on its
  // white card — not a crop of a dark page that no scanner will read.
  const cardRef = useRef<ViewInstance>(null);

  useEffect(() => {
    let cancelled = false;
    // Without an id (a restored route): the newest event this user belongs to.
    (eventId ? getEvent(eventId) : listMyEvents().then((events) => events[0]))
      .then((event) => {
        if (!cancelled) setState(event ? { kind: 'ready', event } : { kind: 'error' });
      })
      .catch(() => {
        if (!cancelled) setState({ kind: 'error' });
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const event = state.kind === 'ready' ? state.event : undefined;
  const url = event ? inviteUrl(event.invite_code) : undefined;

  async function handleShare() {
    if (!event || sharing) return;
    setSharing(true);
    try {
      // RN's own Share — no dependency, and it is the sheet people expect.
      await Share.share({ message: inviteMessage(event.name, event.invite_code) });
    } catch {
      // Dismissing the sheet rejects on some platforms. Nothing to report.
    } finally {
      setSharing(false);
    }
  }

  async function handleSave() {
    if (!event || save.kind === 'saving') return;
    setSave({ kind: 'saving' });
    try {
      // Write-only permission: LEFT adds a file, it never reads the library here.
      const permission = await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) {
        setSave({ kind: 'failed', message: t('host.savePermission') });
        return;
      }
      const uri = await captureRef(cardRef, { format: 'png', quality: 1 });
      await MediaLibrary.Asset.create(uri);
      setSave({ kind: 'done', message: t('host.saved') });
    } catch {
      setSave({ kind: 'failed', message: t('host.saveFailed') });
    }
  }

  function handlePrint() {
    if (!event) return;
    // The browser, not the app: only /j/ is a universal link.
    Linking.openURL(cardMakerUrl(event.invite_code)).catch(() => undefined);
  }

  const note =
    state.kind === 'error'
      ? t('host.signInForInvite')
      : save.kind === 'done' || save.kind === 'failed'
        ? save.message
        : null;

  return (
    <View
      collapsable={false}
      style={[styles.root, { width, paddingBottom: insets.bottom + T.paddingBottom }]}>
      <View collapsable={false} style={styles.head}>
        {event ? (
          <Label numberOfLines={1}>{event.name}</Label>
        ) : (
          <View style={styles.labelSpacer} />
        )}
        <Display size="sm" style={styles.headline}>
          {em(t('host.inviteHeadline'))}
        </Display>
      </View>

      {url ? (
        // The ref goes on a plain wrapper rather than the card: captureRef needs
        // a host view, and it keeps the capture free of the shadow's spill.
        <View ref={cardRef} collapsable={false}>
          <QrCode value={url} />
        </View>
      ) : (
        <QrCodePlaceholder />
      )}

      {/*
        The link itself, so it can be read out or checked against a message.
        What a save did takes its place: no line is reserved under the
        buttons for it (the user, 2026-11-28: too much empty space there).
      */}
      <Text style={[styles.link, note ? styles.note : null]} numberOfLines={1} selectable={!note}>
        {note ?? (url ? url.replace(/^https?:\/\//, '') : ' ')}
      </Text>

      <View style={styles.actions}>
        <Action
          icon="share"
          label={t('host.shareLink')}
          busy={sharing}
          disabled={!event}
          onPress={handleShare}
        />
        <Action
          icon="download"
          label={t('host.saveQr')}
          busy={save.kind === 'saving'}
          disabled={!event}
          onPress={handleSave}
        />
      </View>

      {event ? (
        <PressScale
          accessibilityRole="link"
          accessibilityLabel={t('host.printCard')}
          hitSlop={T.print.hitSlop}
          onPress={handlePrint}
          style={styles.print}>
          <Feather name="printer" size={T.print.icon} color={Colors.textMuted} />
          <Text style={styles.printLabel}>{t('host.printCard')}</Text>
        </PressScale>
      ) : null}
    </View>
  );
}

type ActionProps = {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
};

/**
 * One of the two buttons: a glass capsule, as iOS 26 draws a sheet's actions
 * (the user, 2026-11-28). The sheet behind is a solid surface, so this is
 * not glass on glass.
 */
function Action({ icon, label, busy, disabled, onPress }: ActionProps) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      scale={Press.cardScale}
      onPress={onPress}
      style={[styles.actionSlot, disabled && styles.actionDisabled]}>
      <Glass radius={T.action.height / 2} interactive style={styles.action}>
        {busy ? (
          <ActivityIndicator size="small" color={Colors.text} />
        ) : (
          <Feather name={icon} size={T.action.icon} color={Colors.text} />
        )}
        <Text style={styles.actionLabel} numberOfLines={1}>
          {label}
        </Text>
      </Glass>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    paddingTop: T.paddingTop,
    paddingHorizontal: Spacing.screenX,
  },
  head: {
    alignItems: 'center',
    marginBottom: T.headGap,
  },
  labelSpacer: {
    height: Spacing.md,
  },
  headline: {
    textAlign: 'center',
    marginTop: T.headlineTop,
  },
  link: {
    ...Typography.metaMd,
    color: Colors.textDim,
    marginTop: T.linkTop,
  },
  actions: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: T.action.gap,
    marginTop: T.actionsTop,
  },
  actionSlot: {
    flex: 1,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: T.action.iconGap,
    height: T.action.height,
  },
  actionDisabled: {
    opacity: T.action.disabledOpacity,
  },
  actionLabel: {
    ...Typography.settingsRow,
    color: Colors.text,
  },
  note: {
    color: Colors.textMuted,
  },
  print: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.print.gap,
    marginTop: T.print.top,
    paddingVertical: T.print.paddingY,
  },
  printLabel: {
    ...Typography.metaMd,
    color: Colors.textMuted,
    textDecorationLine: 'underline',
  },
});
