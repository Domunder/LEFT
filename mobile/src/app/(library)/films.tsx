/**
 * 15/16 · Moments
 *
 * **Since 2026-11-29 the screen is a table** (the user, from a mock, replacing
 * the full-bleed hero and the rows described below — do not go back to
 * them): the logo and "LEFT" top left with Join, the plus and the profile
 * button; every moment that is not developed yet as a wide camera card
 * (`TableCard`: the event image drifting, the status pill, the roll's
 * counter, a shutter) — side by side when there are several, and a card that
 * starts a moment when there is none; under them the developed moments as
 * piles of prints (`PrintPile`), two to a row, which can be flicked through.
 * While there is no developed moment, **a sample wedding album** is one of
 * the piles and opens `(library)/sample`. `MomentHero`, `MomentRow` and
 * `NewMomentCard` are unused now. The older notes follow for history.
 *
 * The app's home screen for a returning user: the root layout replaces onto it
 * when a session already exists, and a sign-in on Landing lands here whenever
 * the account already has an event. So a moment here is the way back into
 * whatever that event is currently doing, not just a link to a finished album —
 * see lib/film-status.ts for the routing table.
 *
 * **Two layouts** (redesigned 2026-11-16, the user's call, replacing the
 * full-screen carousel of 2026-11-15):
 *
 *  - No moments yet: one large stack of sample prints, "Start your moment",
 *    with the join capsule on it — and that stack blurred into the backdrop.
 *    This replaces the artboard's centred empty state.
 *  - Otherwise (redesigned 2026-11-21, the user, replacing the cards of
 *    2026-11-16): one moment full-bleed from the top edge (`MomentHero`),
 *    with "Moments" and the buttons floating over it — the first running
 *    one (its latest photo, the roll, the countdown, "Open camera"), or else
 *    the last developed one until the next starts (its album's first photo,
 *    the counts, "Open album"); a mock picture where there is none. Then every
 *    other moment as a row on the page (`MomentRow` — name, counts, when, and
 *    a small stack of prints with a glass "+N"), a hairline between rows, the
 *    developed ones under "Developed". No cards, no borders. A developed
 *    moment's prints are its album's; one that is not shows the viewer's own
 *    frames so far, or samples tagged "Sample". Starting and joining are the
 *    header's plus and people buttons.
 *
 * Where a tap goes: a running moment opens its camera — unless the viewer's
 * roll is used up, then the album's "developing" state; a finished one opens
 * its album. The hero's countdown opens the developing state (the host's
 * "develop now" lives there). A held moment opens its menu.
 *
 * Other deviations from the artboard, all flagged in CLAUDE.md:
 *  - the title is "Moments" (was "Your Films", then "Your Moments")
 *  - the list dissolves into the page under the header and at the very
 *    bottom of the screen (`ScrollEdge`) instead of being cut off there; over
 *    the hero the top edge stays clear until the hero has scrolled away
 *  - the header carries a third control, Join, between the gear and the plus
 *  - a moment reads three phases (not started / live with a countdown /
 *    developed) where the artboard draws two
 *  - a guest sees the "Keep your films" prompt, which the artboard does not draw
 *
 * It sets its own horizontal padding, so `<Screen>` cannot supply it.
 */

import type { Session } from '@supabase/supabase-js';
import { Image } from 'expo-image';
import { type Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CircleIconButton } from '@/components/ui/circle-back-button';
import { GlassButton } from '@/components/ui/glass';
import { KeepYourFilm } from '@/components/ui/keep-your-film';
import { PillButton } from '@/components/ui/pill-button';
import { NewPile, PrintPile } from '@/components/ui/print-pile';
import { em } from '@/components/ui/rich';
import { Screen } from '@/components/ui/screen';
import { ScrollEdge } from '@/components/ui/scroll-edge';
import { Spinner } from '@/components/ui/spinner';
import { TableCard } from '@/components/ui/table-card';
import { Body, Label } from '@/components/ui/typography';
import { SAMPLE_ALBUM } from '@/constants/sample-album';
import { Colors, Films, Glass, ScrollEdge as Edge, Table } from '@/constants/theme';
import { FontFamily } from '@/constants/typography';
import { locale, t } from '@/i18n';
import { getSession, isAnonymous } from '@/lib/auth';
import { prefetchAlbum } from '@/lib/album';
import { loadCovers, type FilmCover } from '@/lib/covers';
import { countdownParts, formatTimeUntil } from '@/lib/event-end';
import { listMyEventSummaries, type EventSummary } from '@/lib/events';
import { destinationFor, filmPhase, tickIntervalMs } from '@/lib/film-status';
import { haptic } from '@/lib/haptics';
import { hiddenMoments } from '@/lib/hidden-moments';
import { takePreloadedMoments } from '@/lib/moments-preload';
import { useMomentActions } from '@/hooks/use-moment-actions';
import { dismissPrompt, isPromptDismissed } from '@/lib/prompt-dismissal';

const LOGO = require('@/assets/images/left-logo.png');
/** Behind the card that starts a moment. */
const START_PICTURE = require('@/assets/images/landing/mountains.jpg');
/** The sample album's pile: its first three prints. */
const SAMPLE_PILE = SAMPLE_ALBUM.slice(0, 3).map((photo) => photo.source);

/** One shared identity for "no events", so a non-ready render is stable. */
const EMPTY: EventSummary[] = [];
const NO_COVERS = new Map<string, FilmCover>();
const NO_PHOTOS: readonly string[] = [];
/** The screen runs to the top edge itself; the header pads the inset. */
const NO_EDGES = [] as const;

/** "October", or "October 2025" for another year — when a developed moment was. */
function monthOf(iso: string, now: Date): string {
  const date = new Date(iso);
  return date.toLocaleDateString(locale(), {
    month: 'long',
    year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric',
  });
}

/** The countdown's two largest units, "01d 23h". */
function countdownOf(event: EventSummary, now: Date): string {
  const [first, second] = countdownParts(new Date(event.ends_at), now);
  return `${first.value}${first.unit} ${second.value}${second.unit}`;
}


type LoadState =
  { kind: 'loading' } | { kind: 'ready'; events: EventSummary[] } | { kind: 'error' };

export default function FilmsScreen() {
  const router = useRouter();
  // The list runs to the screen's physical bottom edge and dissolves there, so
  // the bottom inset is this screen's to hand out, not `<Screen>`'s.
  const insets = useSafeAreaInsets();

  // Read behind the splash at launch (`lib/moments-preload.ts`): the first frame has the cards.
  const [preloaded] = useState(takePreloadedMoments);
  const [state, setState] = useState<LoadState>(() =>
    preloaded ? { kind: 'ready', events: preloaded.events } : { kind: 'loading' }
  );
  const [covers, setCovers] = useState(() => preloaded?.covers ?? NO_COVERS);
  const [session, setSession] = useState<Session | null>(null);
  const [promptDismissed, setPromptDismissed] = useState(true);
  const [now, setNow] = useState(() => new Date());
  /**
   * The header's height. The list runs up under it (2026-11-18, the user):
   * cards slide behind "Moments" and fade out there, still faintly visible,
   * instead of being cut off at the header's lower edge.
   */
  const [headerHeight, setHeaderHeight] = useState(0);

  const load = useCallback(async (isCancelled: () => boolean) => {
    try {
      const [all, current, hidden] = await Promise.all([
        listMyEventSummaries(),
        getSession(),
        hiddenMoments(),
      ]);
      if (isCancelled()) return;

      // Moments a guest removed stay off the list (lib/hidden-moments.ts).
      const events = all.filter((event) => !hidden.has(event.id));
      setState({ kind: 'ready', events });
      setSession(current);
      setNow(new Date());

      // Photos arrive after the cards: the library should never wait on them.
      void loadCovers(events).then((next) => {
        if (!isCancelled()) setCovers(next);
      });

      // Only a guest can be offered the upgrade, and only until they decline it.
      const anonymous = current?.user ? isAnonymous(current.user) : false;
      const dismissed =
        anonymous && current?.user ? await isPromptDismissed(current.user.id) : true;
      if (!isCancelled()) setPromptDismissed(dismissed);
    } catch {
      // A failed refresh keeps the films already on screen.
      if (!isCancelled()) {
        setState((previous) => (previous.kind === 'ready' ? previous : { kind: 'error' }));
      }
    }
  }, []);

  /*
    Re-read on focus, not just on mount. Every route that creates or advances an
    event lands back here, so a library that only loaded once would show a stale
    status — and a stale strip — the moment someone took a photo.
  */
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void load(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [load]),
  );

  const events = useMemo(() => (state.kind === 'ready' ? state.events : EMPTY), [state]);

  /*
    Only tick while something is actually counting down, and at the rate the
    capsules are actually changing — a film in its final hour shows seconds.
    `tickIntervalMs` owns both questions; null means no timer runs at all.
  */
  const interval = tickIntervalMs(events, now);

  useEffect(() => {
    if (interval === null) return;
    const id = setInterval(() => setNow(new Date()), interval);
    return () => clearInterval(id);
  }, [interval]);

  /*
    A moment with a planned start begins by itself (the server's
    `start-due-events` job, every minute). While one is waiting, keep its
    "Starts in 2 h" current, and once the time has come re-read the list until
    the card is live — nobody has to tap anything.
  */
  const planned = useMemo(
    () =>
      events
        .filter((event) => event.status === 'setup' && event.starts_at)
        .map((event) => new Date(event.starts_at as string).getTime()),
    [events]
  );
  useFocusEffect(
    useCallback(() => {
      if (planned.length === 0) return;
      let cancelled = false;
      const id = setInterval(() => {
        setNow(new Date());
        if (planned.some((at) => at <= Date.now())) void load(() => cancelled);
      }, Table.startPollMs);
      return () => {
        cancelled = true;
        clearInterval(id);
      };
    }, [planned, load])
  );

  const user = session?.user;
  const showsPrompt = Boolean(user && isAnonymous(user)) && !promptDismissed;

  const handleDismiss = useCallback(() => {
    setPromptDismissed(true);
    if (user) void dismissPrompt(user.id);
  }, [user]);

  /*
    Linking keeps the same user id, so the events already on screen stay correct —
    only the session's anonymity changes, and re-reading it is what hides the panel.
  */
  const handleLinked = useCallback(() => {
    void getSession()
      .then(setSession)
      .catch(() => setPromptDismissed(true));
  }, []);

  /*
    Switching to an existing account is a different user: everything on screen
    belonged to the guest. Reload here, or go where that account belongs.
  */
  const handleSwitched = useCallback(
    (href: Href) => {
      if (href === '/(library)/films') void load(() => false);
      else router.replace(href);
    },
    [load, router]
  );

  /*
    Hosting needs a full account; joining, shooting and looking do not.

    An anonymous session is sent to `(auth)/create` to link a provider, and that
    screen continues into onboarding once it has one. `create_event()` refuses
    an anonymous caller outright; this is only the half that gives them
    somewhere to go instead of a failure four screens later.

    The session is re-read rather than read off state because the plus is drawn
    during the initial load as well.
  */
  const startNewEvent = useCallback(() => {
    void (async () => {
      const current = session ?? (await getSession().catch(() => null));
      const anonymous = current?.user ? isAnonymous(current.user) : false;
      router.push(anonymous ? '/(auth)/create' : '/(onboarding)/event');
    })();
  }, [router, session]);
  const joinEvent = useCallback(() => router.push('/(modals)/join'), [router]);

  // --- rename / delete / remove (2026-11-21) -------------------------------

  /** Which card's menu is open — the handlers below act on it. */
  const acting = useRef<string | null>(null);
  const openMenu = useMomentActions({
    onRenamed: (name) => {
      const id = acting.current;
      setState((previous) =>
        previous.kind === 'ready'
          ? {
              kind: 'ready',
              events: previous.events.map((event) =>
                event.id === id ? { ...event, name } : event,
              ),
            }
          : previous,
      );
    },
    onGone: () => {
      const id = acting.current;
      setState((previous) =>
        previous.kind === 'ready'
          ? {
              kind: 'ready',
              events: previous.events.filter((event) => event.id !== id),
            }
          : previous,
      );
    },
  });

  // --- the table: cameras on top, prints below ---------------------------

  const { width: windowWidth } = useWindowDimensions();

  const { open, developed } = useMemo(() => {
    const phases = new Map(events.map((event) => [event.id, filmPhase(event, now)]));
    const of = (phase: string) => events.filter((event) => phases.get(event.id) === phase);
    return {
      // Running ones first, then those waiting to be started, the soonest to end first.
      open: [...of('live'), ...of('setup').sort((x, y) => x.ends_at.localeCompare(y.ends_at))],
      // The latest developed first.
      developed: of('developed').sort((x, y) => y.ends_at.localeCompare(x.ends_at)),
    };
  }, [events, now]);

  // The latest developed albums load while Moments is open, so a tap on a pile
  // opens its album at once (2026-11-29).
  const prefetchIds = developed.slice(0, Table.prefetchAlbums).map((event) => event.id).join(',');
  useEffect(() => {
    if (prefetchIds) prefetchIds.split(',').forEach(prefetchAlbum);
  }, [prefetchIds]);

  const menuFor = (event: EventSummary) => () => {
    haptic.press();
    acting.current = event.id;
    openMenu({
      event,
      isHost: event.host_id === user?.id,
      photoCount: event.shotsTaken,
      memberCount: event.memberCount,
    });
  };

  const albumOf = (event: EventSummary) =>
    ({ pathname: '/(library)/album/[id]', params: { id: event.id } }) as const;

  /** One moment that is not developed yet, as a camera card. */
  const card = (event: EventSummary, width: number) => {
    const cover = covers.get(event.id);

    // Not started: the roll, who has joined, and the way to start it (the
    // host's 10) or to wait (a guest's 12) — `destinationFor` decides.
    if (filmPhase(event, now) === 'setup') {
      const go = () => router.push(destinationFor(event, user?.id));
      // A planned start: "Starts in 2 h"; due and not flipped yet: "Starting…".
      const starts = event.starts_at ? new Date(event.starts_at) : null;
      const until = starts ? formatTimeUntil(starts, now) : null;
      const status = until
        ? t('library.cardStarts', { until })
        : starts
          ? t('host.starting')
          : t('library.statusNotStarted');
      return (
        <TableCard
          key={event.id}
          width={width}
          title={event.name}
          accessibilityLabel={t('library.heroA11y', { title: event.name, status })}
          cover={event}
          status={{ label: status, live: false }}
          corner={
            event.roll_size === null
              ? t('library.heroUnlimitedRoll')
              : t('library.cardRoll', { count: event.roll_size })
          }
          meta={t('library.cardJoined', { count: event.memberCount })}
          onPress={go}
          onLongPress={menuFor(event)}
        />
      );
    }

    // Before the reveal `photoCount` is the viewer's own frames (RLS), which
    // is exactly what a used-up roll is measured in.
    const own = cover?.photoCount ?? 0;
    const rollEmpty = event.roll_size !== null && own >= event.roll_size;
    const album = albumOf(event);
    // Nothing left to shoot: the camera would only say so. Go and wait.
    const go = () => router.push(rollEmpty ? album : destinationFor(event, user?.id));
    const time = countdownOf(event, now);
    const status = t('library.cardLive', { time });

    return (
      <TableCard
        key={event.id}
        width={width}
        title={event.name}
        accessibilityLabel={t('library.heroA11y', { title: event.name, status })}
        cover={event}
        status={{
          label: status,
          live: true,
          // The way to the developing state and the host's "develop now".
          onPress: () => router.push(album),
          accessibilityLabel: t('library.heroUntilDevelopsA11y', { time }),
        }}
        // Only once the viewer's own count is known.
        corner={
          cover === undefined
            ? undefined
            : event.roll_size === null
              ? t('library.heroUnlimitedRoll')
              : t('library.cardLeft', { count: Math.max(0, event.roll_size - own) })
        }
        meta={t('library.cardPeople', { count: event.memberCount })}
        onPress={go}
        onLongPress={menuFor(event)}
      />
    );
  };

  const fullWidth = windowWidth - Table.paddingX * 2;
  const pileWidth = Math.floor((fullWidth - Table.pile.columnGap) / 2);
  // Several open moments stand side by side, the next one showing at the edge.
  const deckWidth = fullWidth - Table.card.peek;

  return (
    <Screen transparent padded={false} edges={NO_EDGES}>
      <View
        style={[styles.header, { paddingTop: insets.top }]}
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}>
        <View style={styles.brand} accessible accessibilityRole="header" accessibilityLabel="LEFT">
          <Image source={LOGO} style={styles.logo} accessible={false} />
          <Text style={styles.word}>LEFT</Text>
        </View>

        <View style={styles.headerButtons}>
          <GlassButton
            icon="maximize"
            label={t('library.join')}
            accessibilityLabel={t('library.joinGroup')}
            onPress={joinEvent}
          />
          {/* Creating is the primary action here: the one light control. */}
          <CircleIconButton
            icon="plus"
            variant="light"
            size={Glass.buttonSize}
            iconSize={Films.header.plusIconSize}
            iconColor={Colors.onLight}
            accessibilityLabel={t('library.startMoment')}
            onPress={startNewEvent}
          />
          <GlassButton
            icon="user"
            accessibilityLabel={t('library.settings')}
            onPress={() => router.push('/settings')}
          />
        </View>
      </View>

      {/*
        Loading, load-failed and the table are three different sentences:
        showing only the "start a moment" card to someone who has ten reads as
        data loss.
      */}
      {state.kind === 'loading' ? (
        <View style={styles.centered}>
          <Spinner />
        </View>
      ) : state.kind === 'error' ? (
        <View style={styles.centered}>
          <Body small color={Colors.textDim} style={styles.errorCopy}>
            {t('library.loadFailed')}
          </Body>
          <PillButton
            label={t('common.tryAgain')}
            variant="secondary"
            onPress={() => {
              setState({ kind: 'loading' });
              void load(() => false);
            }}
            style={styles.retry}
          />
        </View>
      ) : (
        // From the screen's top edge: the table scrolls up under the header
        // and dissolves there.
        <View style={[styles.listArea, { marginTop: -headerHeight }]}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: headerHeight + Table.contentTop,
              paddingBottom: Math.max(Films.list.paddingBottom, Edge.bottom) + insets.bottom,
            }}>
            {open.length > 0 ? (
              <Label small style={styles.firstSection}>
                {t('library.sectionActive')}
              </Label>
            ) : null}

            {open.length === 0 ? (
              // Nothing running: the same card, as the way to start one.
              <View style={styles.single}>
                <TableCard
                  width={fullWidth}
                  title={em(t('library.startHeadline'))}
                  accessibilityLabel={t('library.startMoment')}
                  image={START_PICTURE}
                  meta={t('library.startShort')}
                  onPress={startNewEvent}
                />
              </View>
            ) : open.length === 1 ? (
              <View style={styles.single}>{card(open[0], fullWidth)}</View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                snapToInterval={deckWidth + Table.card.gap}
                contentContainerStyle={styles.deck}>
                {open.map((event) => card(event, deckWidth))}
              </ScrollView>
            )}

            {showsPrompt ? (
              <View style={styles.prompt}>
                <KeepYourFilm
                  onLinked={handleLinked}
                  onSwitched={handleSwitched}
                  onDismiss={handleDismiss}
                />
              </View>
            ) : null}

            <Label small style={styles.section}>
              {t('library.sectionDeveloped')}
            </Label>

            <View style={styles.piles}>
              {developed.map((event, i) => {
                const cover = covers.get(event.id);
                const photos = cover?.photoCount ?? event.shotsTaken;
                const meta = `${monthOf(event.ends_at, now)} · ${t('library.pilePhotos', { count: photos })}`;
                return (
                  <PrintPile
                    key={event.id}
                    index={i}
                    width={pileWidth}
                    photos={cover?.uris ?? NO_PHOTOS}
                    title={event.name}
                    meta={meta}
                    accessibilityLabel={t('library.pileA11y', { title: event.name, meta })}
                    onPress={() => router.push(albumOf(event))}
                    onLongPress={menuFor(event)}
                  />
                );
              })}
              {developed.length === 0 ? (
                // Until the first developed moment: a wedding, as a sample.
                <PrintPile
                  index={0}
                  width={pileWidth}
                  photos={SAMPLE_PILE}
                  title={t('library.sampleName')}
                  badge={t('library.sample')}
                  meta={t('library.pilePhotos', { count: SAMPLE_ALBUM.length })}
                  accessibilityLabel={t('library.pileA11y', {
                    title: t('library.sampleName'),
                    meta: t('library.sample'),
                  })}
                  onPress={() => router.push('/(library)/sample')}
                />
              ) : null}
              {/* The empty place after the last pile starts the next moment. */}
              <NewPile
                width={pileWidth}
                title={t('library.newPile')}
                meta={t('library.newPileMeta')}
                onPress={startNewEvent}
              />
            </View>
          </ScrollView>
          <ScrollEdge edge="top" inset={headerHeight} />
          <ScrollEdge edge="bottom" inset={insets.bottom} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Above the table, which scrolls up under it.
  header: {
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Table.paddingX,
    paddingBottom: Films.header.gap,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Table.header.logoGap,
  },
  logo: {
    width: Table.header.logoSize,
    height: Table.header.logoSize,
  },
  word: {
    fontFamily: FontFamily.display,
    fontSize: Table.header.wordSize,
    letterSpacing: Table.header.wordTracking,
    color: Colors.text,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Films.header.buttonGap,
  },
  listArea: {
    flex: 1,
  },
  single: {
    paddingHorizontal: Table.paddingX,
  },
  deck: {
    paddingHorizontal: Table.paddingX,
    gap: Table.card.gap,
  },
  // The guest's "Keep your films" panel, between the cameras and the prints.
  prompt: {
    paddingHorizontal: Films.prompt.paddingX,
    paddingTop: Films.prompt.paddingTop,
  },
  firstSection: {
    paddingHorizontal: Table.paddingX,
    paddingTop: Table.firstSection.top,
    paddingBottom: Table.firstSection.bottom,
  },
  section: {
    paddingHorizontal: Table.paddingX,
    paddingTop: Table.section.top,
    paddingBottom: Table.section.bottom,
  },
  piles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Table.paddingX,
    columnGap: Table.pile.columnGap,
    rowGap: Table.pile.rowGap,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Films.header.paddingX,
  },
  errorCopy: {
    textAlign: 'center',
  },
  retry: {
    marginTop: Films.header.gap,
  },
});
