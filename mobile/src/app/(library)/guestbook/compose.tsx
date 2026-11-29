/**
 * A new guest book entry (1.3.0, step 9) — the last step of all three ways in:
 * after the square camera (`uri` + `look`), after a photo was picked (`uri`),
 * or with nothing, for words alone.
 *
 * The print comes out of a slot at the top, the way an instant camera hands
 * one over (2026-11-29, the user, from a mock): pushed out on a spring, it
 * lands a little askew with a tap of haptics, and its picture then develops
 * out of milky grey. What is typed underneath is written on its bottom edge
 * by hand, as it is typed. Reduced motion: the print fades in, developed.
 *
 * **Edit mode** (`entryId`, 2026-11-29): the author's own entry comes out of
 * the slot as it is, developed, with its words in the field; "Save" writes
 * only the words (`edit_guestbook_entry()`).
 *
 * The picture is prepared once, on arrival (`preparePolaroid()`: square, and
 * in the moment's look for a camera shot), so the print shown is the print
 * saved.
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  type TextInputInstance,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CircleIconButton } from '@/components/ui/circle-back-button';
import { GlassButton } from '@/components/ui/glass';
import { Polaroid } from '@/components/ui/polaroid';
import { em } from '@/components/ui/rich';
import { Screen } from '@/components/ui/screen';
import { Spinner } from '@/components/ui/spinner';
import { Caption, Display } from '@/components/ui/typography';
import { LOOK_RECIPES } from '@/constants/looks';
import { Guestbook, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { messageFor } from '@/lib/auth-errors';
import { getSession } from '@/lib/auth';
import { listMembers, type FilmLook } from '@/lib/events';
import {
  addGuestbookEntry,
  editGuestbookEntry,
  GUESTBOOK_NOTE_MAX,
  loadGuestbook,
  preparePolaroid,
  type GuestbookEntry,
  type PreparedPolaroid,
} from '@/lib/guestbook';
import { haptic } from '@/lib/haptics';

const T = Guestbook.compose;

export default function GuestbookComposeScreen() {
  const router = useRouter();
  const { eventId, uri, look, entryId } = useLocalSearchParams<{
    eventId?: string;
    uri?: string;
    look?: string;
    /** Set: an entry of one's own is being changed, not a new one written. */
    entryId?: string;
  }>();
  const editing = typeof entryId === 'string' && entryId.length > 0;
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();

  const source = typeof uri === 'string' && uri.length > 0 ? uri : null;
  /** Editing: the entry as it stands in the book. */
  const [entry, setEntry] = useState<GuestbookEntry | null>(null);
  const withPhoto = editing ? entry?.photoUri != null : source !== null;
  const [photo, setPhoto] = useState<PreparedPolaroid | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  /** The bottom edge of the print, written on in place. */
  const input = useRef<TextInputInstance>(null);
  /** The name the entry will be signed with: the guest's on this moment's roster. */
  const [author, setAuthor] = useState<string | null>(null);
  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    Promise.all([getSession(), listMembers(eventId)])
      .then(([session, members]) => {
        const mine = members.find((member) => member.user_id === session?.user.id);
        if (!cancelled && mine) setAuthor(mine.display_name);
      })
      .catch(() => {
        // The print is shown unsigned; the book signs it either way.
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  useEffect(() => {
    if (!editing || !eventId) return;
    let cancelled = false;
    loadGuestbook(eventId)
      .then((book) => {
        if (cancelled) return;
        const found = book.entries.find((item) => item.id === entryId && item.mine);
        if (!found) {
          setFailed(t('album.guestbookLoadFailed'));
          return;
        }
        setEntry(found);
        setNote(found.note ?? '');
      })
      .catch((e) => {
        if (!cancelled) setFailed(messageFor(e));
      });
    return () => {
      cancelled = true;
    };
  }, [editing, eventId, entryId]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/(library)/films'));

  useEffect(() => {
    if (!source) return;
    let cancelled = false;
    const film = look && look in LOOK_RECIPES ? (look as FilmLook) : null;
    preparePolaroid(source, film)
      .then((prepared) => {
        if (!cancelled) setPhoto(prepared);
      })
      .catch((e) => {
        if (!cancelled) setFailed(messageFor(e));
      });
    return () => {
      cancelled = true;
    };
  }, [source, look]);

  // --- the print coming out of the slot ---
  const ready = editing ? entry !== null : !withPhoto || photo !== null;
  const [height, setHeight] = useState(0);
  /** 0 = still inside the slot, 1 = out. */
  const out = useSharedValue(0);
  /** 1 = the picture is still grey, 0 = developed. */
  const fog = useSharedValue(1);
  const measured = height > 0;

  useEffect(() => {
    if (!ready || !measured) return;
    // An entry being edited is developed already; it only comes out again.
    if (editing) fog.value = 0;
    if (reduceMotion) {
      fog.value = 0;
      out.value = withTiming(1, { duration: T.fadeMs });
      return;
    }
    out.value = withSpring(1, T.eject, (finished) => {
      if (finished) scheduleOnRN(haptic.tap);
    });
    if (!withPhoto && !editing) {
      const timer = setTimeout(() => input.current?.focus(), T.eject.duration);
      return () => clearTimeout(timer);
    }
    if (!editing) {
      fog.value = withDelay(
        T.eject.duration + T.developDelayMs,
        withTiming(0, { duration: T.developMs, easing: Easing.out(Easing.quad) })
      );
    }
  }, [ready, measured, out, fog, reduceMotion, editing, withPhoto]);

  const print = useAnimatedStyle(
    () => ({
      opacity: reduceMotion ? out.value : height === 0 ? 0 : 1,
      transform: reduceMotion
        ? []
        : [
            { translateY: (out.value - 1) * (height + T.slotHeight) + out.value * T.drop },
            { rotate: `${out.value * T.landTilt}deg` },
          ],
    }),
    [reduceMotion, height]
  );

  const trimmed = note.trim();
  const canSave =
    ready &&
    !failed &&
    !saving &&
    !!eventId &&
    (withPhoto || trimmed.length > 0) &&
    // Editing: only when something changed.
    (!editing || trimmed !== (entry?.note ?? ''));

  async function save() {
    if (!canSave || !eventId) return;
    setSaving(true);
    try {
      if (editing && entry) await editGuestbookEntry(entry.id, trimmed);
      else await addGuestbookEntry({ eventId, note: trimmed, photo });
      haptic.success();
      close();
    } catch (e) {
      haptic.error();
      Alert.alert(
        t(editing ? 'album.guestbookEditFailed' : 'album.guestbookSaveFailed'),
        messageFor(e)
      );
      setSaving(false);
    }
  }

  const printWidth = width * T.width;

  return (
    <Screen transparent>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <CircleIconButton icon="x" accessibilityLabel={t('common.close')} onPress={close} />
          {/* In the header: at the bottom it sat on the keyboard, over what was being written. */}
          <GlassButton
            icon="check"
            label={
              editing
                ? saving
                  ? t('album.guestbookEditSaving')
                  : t('common.save')
                : saving
                  ? t('album.guestbookSaving')
                  : t('camera.add')
            }
            accessibilityLabel={editing ? t('common.save') : t('album.guestbookSave')}
            disabled={!canSave}
            onPress={() => void save()}
          />
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          // iOS: the keyboard's height becomes inset, so the print can scroll above it.
          automaticallyAdjustKeyboardInsets>
          <Display size="md">
            {em(
              t(
                editing
                  ? 'album.guestbookEditHeadline'
                  : withPhoto
                    ? 'album.guestbookComposeHeadline'
                    : 'album.guestbookNoteHeadline'
              )
            )}
          </Display>

          <View style={styles.printer}>
            <View style={[styles.slot, { width: printWidth + 2 * T.slotOverhang }]} />
            {/* The window the print slides into view through. */}
            <View style={[styles.window, { minHeight: printWidth }]}>
              {failed ? (
                <Caption>{failed}</Caption>
              ) : !ready ? (
                <Spinner />
              ) : (
                <Animated.View
                  style={print}
                  onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
                  {/* A tap anywhere on the print puts the cursor on its bottom edge. */}
                  <Pressable
                    accessible={false}
                    disabled={saving}
                    onPress={() => input.current?.focus()}>
                    <Polaroid
                      width={printWidth}
                      photoUri={editing ? (entry?.photoUri ?? null) : (photo?.uri ?? null)}
                      note={null}
                      author={author}
                      fog={withPhoto && !editing ? fog : undefined}
                      writable={{
                        value: note,
                        onChangeText: setNote,
                        placeholder: t('album.guestbookTapToWrite'),
                        maxLength: GUESTBOOK_NOTE_MAX,
                        editable: !saving,
                        inputRef: input,
                      }}
                    />
                  </Pressable>
                </Animated.View>
              )}
            </View>
          </View>

          <Caption style={styles.count}>
            {note.length}/{GUESTBOOK_NOTE_MAX}
          </Caption>
        </ScrollView>

      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Guestbook.headerGap,
  },
  content: {
    paddingBottom: Spacing.screenBottom,
  },
  printer: {
    alignItems: 'center',
    marginTop: T.gap,
    marginBottom: T.gap,
  },
  slot: {
    height: T.slotHeight,
    borderRadius: T.slotHeight / 2,
    backgroundColor: T.slotColor,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: T.slotBorder,
    zIndex: 1,
  },
  // Padded at the sides and below so the print's shadow is not cut.
  window: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: T.windowPad,
    paddingBottom: T.windowPad + T.drop,
    marginTop: -T.slotHeight / 2,
    paddingTop: T.slotHeight / 2,
  },
  count: {
    alignSelf: 'center',
    marginTop: T.countTop,
  },
});
