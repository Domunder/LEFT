/**
 * The guest book, advertised (2026-11-29, the user: a book icon in the
 * album's bar was too easy to miss). A row with a book on a small sheet of
 * the polaroids' paper — light, so it is seen on the dark page (the fan of
 * tiny prints and the blank print with a plus that stood here first were
 * "not possible to see") — the title, how many entries there are, and the
 * way in.
 *
 * It stands under the album's header (developing and developed) and at the top
 * of "Your shots". It reads the book itself on focus and draws nothing while
 * that is unknown or the host has switched the guest book off.
 */

import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { PressScale } from './press-scale';
import { Colors, Guestbook, Press } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';
import { loadGuestbook, type GuestbookEntry } from '@/lib/guestbook';
import { haptic } from '@/lib/haptics';

const T = Guestbook.teaser;

export function GuestbookTeaser({
  eventId,
  sampleCount,
  style,
}: {
  eventId: string;
  /** The sample album's book: nothing is loaded, this many entries are in it. */
  sampleCount?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const router = useRouter();
  const [entries, setEntries] = useState<GuestbookEntry[] | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (sampleCount !== undefined) return;
      let cancelled = false;
      loadGuestbook(eventId)
        .then((book) => {
          if (!cancelled) setEntries(book.event.guestbook ? book.entries : null);
        })
        .catch(() => {
          // Unknown: the row stays as it was.
        });
      return () => {
        cancelled = true;
      };
    }, [eventId, sampleCount])
  );

  if (entries === null && sampleCount === undefined) return null;

  const count = sampleCount ?? entries?.length ?? 0;
  const line =
    sampleCount !== undefined
      ? t('album.guestbookTeaserSample')
      : count === 0 ? t('album.guestbookTeaserEmpty') : t('album.guestbookTeaserCount', { count });

  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={`${t('album.guestbook')}. ${line}`}
      scale={Press.cardScale}
      onPress={() => {
        haptic.select();
        router.push({ pathname: '/(library)/guestbook/[id]', params: { id: eventId } });
      }}
      style={[styles.row, style]}>
      <View style={styles.icon}>
        <Feather name="book-open" size={T.icon.size} color={Guestbook.ink} />
      </View>

      <View style={styles.copy}>
        <Text style={styles.title} numberOfLines={1}>
          {t('album.guestbook')}
        </Text>
        <Text style={styles.line} numberOfLines={2}>
          {line}
        </Text>
      </View>

      <Feather name="chevron-right" size={T.chevron} color={Colors.textMuted} />
    </PressScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.gap,
    padding: T.padding,
    borderRadius: T.radius,
    backgroundColor: T.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: T.border,
  },
  icon: {
    width: T.icon.box,
    height: T.icon.box,
    borderRadius: T.icon.radius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Guestbook.paper,
    transform: [{ rotate: `${T.icon.tilt}deg` }],
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: T.copyGap,
  },
  title: {
    ...Typography.displayXs,
    fontSize: T.titleSize,
    lineHeight: T.titleSize * 1.2,
    color: Colors.text,
  },
  line: {
    ...Typography.metaMd,
    color: Colors.textMuted,
  },
});
