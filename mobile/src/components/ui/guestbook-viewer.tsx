/**
 * A guest book entry opened large, with the others beside it (2026-11-29, the
 * user: "swipe right and left and also down to see the overview again,
 * similar like on the photos").
 *
 * Sideways pages through every entry, in the book's order; a drag down takes
 * the print with the finger, fades the page back in and, past a distance or
 * with a flick, closes — otherwise it settles back on a spring. A tap beside
 * the print closes too. Under the print: "2 / 7", and delete (the author or
 * the host) or report (anyone else) for the entry that is showing, and a
 * pencil for one's own (2026-11-29).
 *
 * A transparent `Modal` so it covers the screen's header, with its own
 * gesture root (a Modal is a separate native window). The pan only wakes on a
 * vertical drag and gives way to a sideways one, so the pages keep the
 * system's own scrolling.
 *
 * Not `PhotoViewer`: that draws photos edge to edge and zooms; this is paper
 * with words on it.
 */

import { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { GlassButton } from './glass';
import { Polaroid } from './polaroid';
import { Colors, Glass as GlassTokens, Guestbook, Springs } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import { t } from '@/i18n';
import type { GuestbookEntry } from '@/lib/guestbook';

const T = Guestbook.detail;

export function GuestbookViewer({
  entries,
  index,
  isHost,
  readOnly = false,
  onClose,
  onDelete,
  onEdit,
  onReport,
}: {
  entries: GuestbookEntry[];
  /** The entry to open on; null keeps the viewer closed. */
  index: number | null;
  isHost: boolean;
  /** The sample book: nothing to edit, delete or report. */
  readOnly?: boolean;
  onClose: () => void;
  onDelete: (entry: GuestbookEntry) => void;
  /** The author changes their words. */
  onEdit: (entry: GuestbookEntry) => void;
  onReport: (entry: GuestbookEntry) => void;
}) {
  return (
    <Modal
      visible={index !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      {index !== null && entries.length > 0 ? (
        <GestureHandlerRootView style={styles.root}>
          <Pages
            entries={entries}
            start={Math.min(index, entries.length - 1)}
            isHost={isHost}
            readOnly={readOnly}
            onClose={onClose}
            onDelete={onDelete}
            onEdit={onEdit}
            onReport={onReport}
          />
        </GestureHandlerRootView>
      ) : null}
    </Modal>
  );
}

function Pages({
  entries,
  start,
  isHost,
  readOnly = false,
  onClose,
  onDelete,
  onEdit,
  onReport,
}: {
  entries: GuestbookEntry[];
  start: number;
  isHost: boolean;
  /** The sample book: nothing to edit, delete or report. */
  readOnly?: boolean;
  onClose: () => void;
  onDelete: (entry: GuestbookEntry) => void;
  onEdit: (entry: GuestbookEntry) => void;
  onReport: (entry: GuestbookEntry) => void;
}) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(start);
  const shown = entries[Math.min(current, entries.length - 1)];
  const someone = t('album.guestbookSomeone');

  const close = useRef(onClose);
  close.current = onClose;
  const leave = useCallback(() => close.current(), []);

  /** How far the print has been dragged down. */
  const drag = useSharedValue(0);

  // Gesture Handler 3 deprecates the builder API; migrate with the camera and PhotoViewer.
  const pan = Gesture.Pan()
    .activeOffsetY(T.dragSlop)
    .failOffsetX([-T.dragSlop, T.dragSlop])
    .onUpdate((event) => {
      drag.value = Math.max(0, event.translationY);
    })
    .onEnd((event) => {
      if (drag.value > T.dismissDistance || event.velocityY > T.dismissVelocity) {
        drag.value = withTiming(height, { duration: T.leaveMs }, (finished) => {
          if (finished) scheduleOnRN(leave);
        });
      } else {
        drag.value = withSpring(0, Springs.momentum);
      }
    });

  const scrim = useAnimatedStyle(() => ({
    opacity: interpolate(drag.value, [0, height * T.fadeOver], [1, 0], 'clamp'),
  }));
  const moved = useAnimatedStyle(() => ({
    transform: [
      { translateY: drag.value },
      { scale: interpolate(drag.value, [0, height], [1, T.dragScale], 'clamp') },
    ],
  }));

  const onSettled = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const page = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrent(Math.max(0, Math.min(entries.length - 1, page)));
  };

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, scrim]} />

      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.root, moved]}>
          <FlatList
            data={entries}
            keyExtractor={(entry) => entry.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={start}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            onMomentumScrollEnd={onSettled}
            renderItem={({ item }) => (
              <Pressable
                style={[styles.page, { width }]}
                accessibilityLabel={t('common.close')}
                onPress={leave}>
                {/* Taps on the print itself do not close it. */}
                <Pressable>
                  <Polaroid
                    width={width - 2 * T.inset}
                    photoUri={item.photoUri}
                    note={item.note}
                    author={item.author ?? someone}
                  />
                </Pressable>
              </Pressable>
            )}
          />
        </Animated.View>
      </GestureDetector>

      <Animated.View style={[styles.actions, scrim]} pointerEvents="box-none">
        {!readOnly && shown.mine ? (
          <GlassButton
            icon="edit-2"
            accessibilityLabel={t('album.guestbookEditA11y')}
            onPress={() => onEdit(shown)}
          />
        ) : null}
      </Animated.View>

      {/* Close where it is everywhere else: top left (the user, 2026-11-29). */}
      <Animated.View
        style={[styles.top, { top: insets.top + T.topInset }, scrim]}
        pointerEvents="box-none">
        <GlassButton icon="x" accessibilityLabel={t('common.close')} onPress={leave} />
        <Text style={styles.count}>
          {current + 1} / {entries.length}
        </Text>
        {/* Delete (red, as on a photo) or report: top right (the user, 2026-11-29). */}
        {readOnly ? (
          <View style={styles.topSpacer} />
        ) : shown.mine || isHost ? (
          <GlassButton
            icon="trash-2"
            color={Colors.destructive}
            accessibilityLabel={t('album.guestbookDeleteA11y')}
            onPress={() => onDelete(shown)}
          />
        ) : (
          <GlassButton
            icon="flag"
            accessibilityLabel={t('album.guestbookReportA11y')}
            onPress={() => onReport(shown)}
          />
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrim: {
    backgroundColor: T.scrim,
  },
  page: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: T.actionsBottom,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: T.actionGap,
  },
  top: {
    position: 'absolute',
    left: T.topSide,
    right: T.topSide,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topSpacer: {
    width: GlassTokens.buttonSize,
  },
  count: {
    ...Typography.metaMd,
    color: Colors.textMuted,
    fontVariant: ['tabular-nums'],
    minWidth: T.countWidth,
    textAlign: 'center',
  },
});
