/**
 * "Add to the guest book" — the app's own chooser (2026-11-29, the user: not
 * the system's action sheet). Three rows on the app's bottom sheet: take a
 * polaroid, choose a photo, write a note. Each guest leaves one polaroid and
 * one note, so a kind already used is dimmed and says so.
 *
 * A transparent `Modal` so it covers the screen's header; it carries its own
 * gesture root because a Modal is a separate native window, and the sheet
 * drags.
 */

import { Feather } from '@expo/vector-icons';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { PressScale } from './press-scale';
import { em } from './rich';
import { Sheet } from './sheet';
import { Display } from './typography';
import { Colors, Guestbook, Press } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';

const T = Guestbook.chooser;

export type GuestbookChoice = 'camera' | 'library' | 'note';

type Row = {
  choice: GuestbookChoice;
  icon: keyof typeof Feather.glyphMap;
  title: string;
  body: string;
  available: boolean;
};

export function GuestbookAddSheet({
  visible,
  canPhoto,
  canNote,
  onChoose,
  onClose,
  onDismissed,
}: {
  visible: boolean;
  /** The guest's polaroid is still to be made. */
  canPhoto: boolean;
  /** The guest's note is still to be written. */
  canNote: boolean;
  onChoose: (choice: GuestbookChoice) => void;
  onClose: () => void;
  /**
   * iOS: the sheet's window is fully gone. Apple's photo picker can only be
   * presented after this — opened while the Modal was still closing, it never
   * appeared (2026-11-29, the user: "the upload of a picture doesn't work").
   */
  onDismissed?: () => void;
}) {
  const rows: Row[] = [
    {
      choice: 'camera',
      icon: 'camera',
      title: t('album.guestbookTake'),
      body: t('album.guestbookTakeSub'),
      available: canPhoto,
    },
    {
      choice: 'library',
      icon: 'image',
      title: t('album.guestbookPick'),
      body: t('album.guestbookPickSub'),
      available: canPhoto,
    },
    {
      choice: 'note',
      icon: 'edit-3',
      title: t('album.guestbookWrite'),
      body: t('album.guestbookWriteSub'),
      available: canNote,
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={onDismissed}>
      <GestureHandlerRootView style={styles.root}>
        <Sheet onDismiss={onClose}>
          <Display size="xs">{em(t('album.guestbookChooseTitle'))}</Display>
          <View style={styles.rows}>
            {rows.map((row) => (
              <PressScale
                key={row.choice}
                accessibilityRole="button"
                accessibilityLabel={`${row.title}. ${row.available ? row.body : t('album.guestbookUsed')}`}
                accessibilityState={{ disabled: !row.available }}
                disabled={!row.available}
                scale={Press.cardScale}
                onPress={() => onChoose(row.choice)}
                style={[styles.row, row.available ? null : styles.used]}>
                <View style={styles.icon}>
                  <Feather name={row.icon} size={T.iconSize} color={Colors.text} />
                </View>
                <View style={styles.copy}>
                  <Text style={styles.title} numberOfLines={1}>
                    {row.title}
                  </Text>
                  <Text style={styles.body} numberOfLines={2}>
                    {row.available ? row.body : t('album.guestbookUsed')}
                  </Text>
                </View>
                {row.available ? (
                  <Feather name="chevron-right" size={T.chevron} color={Colors.textMuted} />
                ) : (
                  <Feather name="check" size={T.chevron} color={Colors.textMuted} />
                )}
              </PressScale>
            ))}
          </View>
        </Sheet>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  rows: {
    gap: T.gap,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.rowGap,
    padding: T.padding,
    borderRadius: T.radius,
    backgroundColor: T.bg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: T.border,
  },
  used: {
    opacity: T.usedOpacity,
  },
  icon: {
    width: T.iconBox,
    height: T.iconBox,
    borderRadius: T.iconBox / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: T.iconBg,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: T.copyGap,
  },
  title: {
    ...Typography.body,
    color: Colors.text,
  },
  body: {
    ...Typography.metaMd,
    color: Colors.textMuted,
  },
});
