/**
 * The guest book (1.3.0, step 9) — reached from the book button in an album's
 * top bar, before and after the film is developed.
 *
 * Polaroids and notes, two to a row and slightly askew, newest first. Everyone
 * in the moment sees every entry at once: the guest book is not part of the
 * reveal. The plus offers three ways in — the square camera, a photo from the
 * phone, or just words — until the viewer's three entries are used
 * (`add_guestbook_entry()` is the judge). A tap opens an entry large; its
 * author or the host can delete it there, anyone else can report it; the
 * author can also change the words (the composer, in edit mode). Entries are
 * added and edited before, during and after the event.
 *
 * Re-read on focus and every `Guestbook.pollMs` while open: no realtime.
 *
 * **Flagged:** the plan said "a tab in the album". The album is one route with
 * two quite different states, so the book is its own screen behind a button in
 * the album's bar instead.
 */

import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image as RNImage,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';

import { CircleIconButton } from '@/components/ui/circle-back-button';
import { GuestbookAddSheet, type GuestbookChoice } from '@/components/ui/guestbook-add-sheet';
import { GuestbookViewer } from '@/components/ui/guestbook-viewer';
import { GuestbookWall } from '@/components/ui/guestbook-wall';
import { PillButton } from '@/components/ui/pill-button';
import { Polaroid } from '@/components/ui/polaroid';
import { PressScale } from '@/components/ui/press-scale';
import { em } from '@/components/ui/rich';
import { Screen } from '@/components/ui/screen';
import { Spinner } from '@/components/ui/spinner';
import { Body, Caption, Display } from '@/components/ui/typography';
import { SAMPLE_BOOK_ID, SAMPLE_GUESTBOOK } from '@/constants/sample-guestbook';
import { Colors, Guestbook as T, GuestbookWall as Wall, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { messageFor } from '@/lib/auth-errors';
import {
  deleteGuestbookEntry,
  loadGuestbook,
  reportGuestbookEntry,
  type Guestbook,
  type GuestbookEntry,
} from '@/lib/guestbook';
import { haptic } from '@/lib/haptics';
import { pickOnePhoto } from '@/lib/import-photos';

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; book: Guestbook };

export default function GuestbookScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { width } = useWindowDimensions();

  const [state, setState] = useState<State>({ kind: 'loading' });
  /** The entry the viewer opened on. The viewer pages by itself from there. */
  const [open, setOpen] = useState<GuestbookEntry | null>(null);

  /*
    The sample wedding album's book (2026-11-29, the user): bundled entries,
    nothing loaded, nothing to add, edit, delete or report.
  */
  const sample = id === SAMPLE_BOOK_ID;
  const sampleEntries = useMemo<GuestbookEntry[] | null>(
    () =>
      sample
        ? SAMPLE_GUESTBOOK.map((entry) => ({
            id: entry.id,
            userId: '',
            author: entry.by,
            note: t(entry.noteKey),
            photoUri:
              entry.source !== null ? RNImage.resolveAssetSource(entry.source)?.uri ?? null : null,
            createdAt: '',
            mine: false,
          }))
        : null,
    [sample]
  );

  const load = useCallback(async () => {
    if (!id || sample) return;
    try {
      const book = await loadGuestbook(id);
      setState({ kind: 'ready', book });
    } catch (e) {
      // A failed refresh keeps what is on screen.
      setState((current) =>
        current.kind === 'ready' ? current : { kind: 'error', message: messageFor(e) }
      );
    }
  }, [id, sample]);

  useFocusEffect(
    useCallback(() => {
      void load();
      const timer = setInterval(() => void load(), T.pollMs);
      return () => clearInterval(timer);
    }, [load])
  );

  const close = () => (router.canGoBack() ? router.back() : router.replace('/(library)/films'));
  const book = state.kind === 'ready' ? state.book : null;
  const entries = sampleEntries ?? book?.entries ?? [];
  const openIndex = open ? entries.findIndex((entry) => entry.id === open.id) : -1;
  const canAdd = book !== null && book.event.guestbook && book.left > 0;

  /** The app's own chooser, not the system's action sheet (the user, 2026-11-29). */
  const [choosing, setChoosing] = useState(false);
  function add() {
    haptic.select();
    setChoosing(true);
  }
  /** A choice waits for the sheet to be gone before it opens anything (iOS). */
  const chosen = useRef<GuestbookChoice | null>(null);
  function choose(choice: GuestbookChoice) {
    setChoosing(false);
    if (Platform.OS === 'ios') {
      chosen.current = choice;
      return;
    }
    run(choice);
  }
  function dismissed() {
    const choice = chosen.current;
    chosen.current = null;
    if (choice) run(choice);
  }
  function run(choice: GuestbookChoice) {
    if (!book) return;
    const eventId = book.event.id;
    if (choice === 'camera') {
      router.push({ pathname: '/(capture)/polaroid', params: { eventId, look: book.event.look } });
    } else if (choice === 'library') {
      pickOnePhoto()
        .then((uri) => {
          if (uri) router.push({ pathname: '/(library)/guestbook/compose', params: { eventId, uri } });
        })
        .catch((e) => Alert.alert(t('album.guestbookSaveFailed'), messageFor(e)));
    } else {
      router.push({ pathname: '/(library)/guestbook/compose', params: { eventId } });
    }
  }

  function confirmDelete(entry: GuestbookEntry) {
    if (!book) return;
    Alert.alert(t('album.guestbookDeleteTitle'), t('album.guestbookDeleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          deleteGuestbookEntry(book.event.id, entry)
            .then(() => {
              setOpen(null);
              return load();
            })
            .catch((e) => Alert.alert(t('album.guestbookDeleteFailed'), messageFor(e)));
        },
      },
    ]);
  }

  function confirmReport(entry: GuestbookEntry) {
    Alert.alert(t('album.guestbookReportTitle'), t('album.reportBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('album.report'),
        style: 'destructive',
        onPress: () => {
          reportGuestbookEntry(entry.id)
            .then(() => {
              setOpen(null);
              Alert.alert(t('album.reported'));
            })
            .catch((e) => Alert.alert(t('album.guestbookReportTitle'), messageFor(e)));
        },
      },
    ]);
  }

  const column = (width - 2 * Spacing.screenX - T.grid.gap) / 2;
  const someone = t('album.guestbookSomeone');

  return (
    <Screen transparent edges={['top']}>
      <Stack.Screen options={{ gestureEnabled: open === null }} />

      <View style={styles.header}>
        <CircleIconButton icon="chevron-left" accessibilityLabel={t('common.back')} onPress={close} />
        {canAdd ? (
          <CircleIconButton icon="plus" accessibilityLabel={t('album.guestbookAdd')} onPress={add} />
        ) : null}
      </View>

      {!book && !sample ? (
        <View style={styles.center}>
          {state.kind === 'error' ? (
            <>
              <Body small color={Colors.textDim}>
                {t('album.guestbookLoadFailed')}
              </Body>
              <Caption>{state.message}</Caption>
            </>
          ) : (
            <Spinner />
          )}
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(entry) => entry.id}
          numColumns={2}
          // Wider than the column: a tilted print's corners are not cut at the sides.
          style={styles.bleed}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.intro}>
              <Display size="md">{em(t('album.guestbookHeadline'))}</Display>
              <Body small color={Colors.textDim}>
                {!book
                  ? t('album.guestbookSampleBody')
                  : !book.event.guestbook
                  ? t('album.guestbookOff')
                  : book.left > 0
                    ? `${t('album.guestbookBody')} ${t('album.guestbookLeft', { count: book.left })}`
                    : t('album.guestbookFull')}
              </Body>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              {/* What the book becomes: sample prints on a white wall. */}
              <GuestbookWall width={width - 2 * Spacing.screenX} />
              <Body small color={Colors.textDim} style={styles.emptyCopy}>
                {t('album.guestbookEmpty')}
              </Body>
              {canAdd ? (
                <PillButton label={t('album.guestbookAdd')} icon="plus" onPress={add} />
              ) : null}
            </View>
          }
          renderItem={({ item, index }) => (
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={`${item.author ?? someone}${item.note ? `: ${item.note}` : ''}`}
              onPress={() => {
                haptic.select();
                setOpen(item);
              }}>
              <Polaroid
                width={column}
                photoUri={item.photoUri}
                note={item.note}
                author={item.author ?? someone}
                tilt={T.tilt[index % T.tilt.length]}
                noteLines={T.grid.noteLines}
              />
            </PressScale>
          )}
        />
      )}

      <GuestbookAddSheet
        visible={choosing}
        canPhoto={book?.canPhoto ?? false}
        canNote={book?.canNote ?? false}
        onChoose={choose}
        onClose={() => setChoosing(false)}
        onDismissed={dismissed}
      />

      {/* An entry, large: swipe sideways through the book, down to close. */}
      <GuestbookViewer
        entries={entries}
        readOnly={sample}
        index={openIndex >= 0 ? openIndex : null}
        isHost={book?.isHost ?? false}
        onClose={() => setOpen(null)}
        onDelete={confirmDelete}
        onEdit={(entry) => {
          if (!book) return;
          // The viewer is a Modal: it has to go before a screen can come.
          setOpen(null);
          router.push({
            pathname: '/(library)/guestbook/compose',
            params: { eventId: book.event.id, entryId: entry.id },
          });
        }}
        onReport={confirmReport}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: T.headerGap,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: T.introGap,
  },
  bleed: {
    marginHorizontal: -T.grid.bleed,
  },
  list: {
    paddingHorizontal: T.grid.bleed,
    paddingTop: T.grid.bleed,
    paddingBottom: T.grid.paddingBottom,
  },
  row: {
    gap: T.grid.gap,
    marginBottom: T.grid.gap,
    alignItems: 'flex-start',
  },
  intro: {
    gap: T.introGap,
    marginBottom: T.introBottom,
  },
  empty: {
    gap: Wall.gap,
  },
  emptyCopy: {
    textAlign: 'center',
  },
});
