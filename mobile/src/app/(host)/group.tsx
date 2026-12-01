/**
 * 10 · Your Group
 *
 * The host watching their group fill up, and the button that starts filming.
 *
 * The roster is **live**: `subscribeToMembers` re-reads it on every change to
 * `event_members`, so a guest tapping an invite on the other side of the room
 * appears here without the host touching anything. That is the whole point of
 * the screen — a static list would leave the host refreshing a page to find out
 * whether their party had arrived.
 *
 * "Start the Event" is the one thing that moves `events.status` off 'setup'.
 * Screen 12 waits on exactly that transition. It also deals the missions, which
 * is why their row ("Missions · On · 1 per guest", to `(host)/missions`) sits
 * just above it: the list is locked from that tap on. So the tap asks first
 * (2026-11-19, the user): a system alert saying what can no longer change.
 *
 * The ambient glow lives in (host)/_layout.tsx, which is why this is `transparent`.
 */

import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { CircleIconButton } from '@/components/ui/circle-back-button';
import { MemberBubbles } from '@/components/ui/member-bubbles';
import { PillButton } from '@/components/ui/pill-button';
import { PressScale } from '@/components/ui/press-scale';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { StatusPill } from '@/components/ui/status-pill';
import { Body, Label } from '@/components/ui/typography';
import { Colors, Group, MissionsEditor, Press, Spacing } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import {
  getEvent,
  listMembers,
  listMyEvents,
  startEvent,
  subscribeToMembers,
  type Event,
  type EventMember,
} from '@/lib/events';
import { handMissionsEvent } from '@/lib/missions';
import { t } from '@/i18n';
import { formatEndDate, formatEndTime, formatTimeUntil } from '@/lib/event-end';
import { askForPushOnce, claimPushExplainer } from '@/lib/push';
import { isUnlimitedGroup } from '@/lib/roll';

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; event: Event }
  | { kind: 'error' };

/** The Missions row's status — "On · 1 per guest" or "Off". */
function missionsStatus(perGuest: number | null): string {
  return perGuest === null ? t('missions.rowOff') : t('missions.rowOn', { count: perGuest });
}

export default function GroupScreen() {
  const router = useRouter();
  // `invite=1` from 05.1: the event was just created, so the QR sheet opens
  // over this screen at once.
  const { eventId, invite } = useLocalSearchParams<{ eventId?: string; invite?: string }>();

  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  /*
    The roster, and who was on it when it first arrived (`seed`). Null until
    then. Anyone not in the seed joined while the host was watching, and their
    chip springs in; the people already there are simply there.
  */
  const [roster, setRoster] = useState<{
    members: EventMember[];
    seed: ReadonlySet<string>;
  } | null>(null);
  const setMembers = useCallback(
    (members: EventMember[]) =>
      setRoster((previous) => ({
        members,
        seed: previous?.seed ?? new Set(members.map((member) => member.user_id)),
      })),
    []
  );
  const members = roster?.members ?? [];
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /*
    Resolve the event the same way 09 does: the param when 09 passed one, else
    the newest event this user belongs to. That second path is what makes a warm
    start onto this route work, and what the dev-skip button relies on.
  */
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const event = eventId ? await getEvent(eventId) : (await listMyEvents())[0];
        if (cancelled) return;

        if (!event) {
          setState({ kind: 'error' });
          return;
        }

        setState({ kind: 'ready', event });
        setMembers(await listMembers(event.id));
      } catch {
        if (!cancelled) setState({ kind: 'error' });
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [eventId, setMembers]);

  // Held live only once there is an event to subscribe to.
  const event = state.kind === 'ready' ? state.event : undefined;

  /*
    Keyed on the id rather than the event object: a re-read that returns an
    equal-but-new row would otherwise tear the channel down and rebuild it,
    dropping any change that landed in between.
  */
  const liveEventId = event?.id;

  useEffect(() => {
    if (!liveEventId) return;
    return subscribeToMembers(liveEventId, setMembers);
  }, [liveEventId, setMembers]);

  /*
    Coming back from the Missions screen: re-read the event so the row's
    "On · 2 per guest" is what the host just set. A failed re-read keeps the
    row as it was.
  */
  useFocusEffect(
    useCallback(() => {
      if (!liveEventId) return;
      let cancelled = false;
      getEvent(liveEventId)
        .then((fresh) => {
          if (!cancelled) setState({ kind: 'ready', event: fresh });
        })
        .catch(() => {});
      return () => {
        cancelled = true;
      };
    }, [liveEventId])
  );

  const openInvite = useCallback(
    (id: string) => router.push({ pathname: '/invite-sheet', params: { eventId: id } }),
    [router]
  );

  /*
    Straight from creating the event: the QR sheet comes up by itself, once,
    as soon as there is an event to invite to. When the host has put it away
    again they are asked about notifications — the QR code first, the question
    after it (2026-11-29, the user; the other way round before).
  */
  const invited = useRef(false);
  const notifyAfterInvite = useRef(false);
  const eventName = event?.name;
  useEffect(() => {
    if (invite !== '1' || !liveEventId || invited.current) return;
    invited.current = true;
    notifyAfterInvite.current = true;
    openInvite(liveEventId);
  }, [invite, liveEventId, openInvite]);

  useFocusEffect(
    useCallback(() => {
      // Back here with the sheet gone.
      if (!notifyAfterInvite.current || !invited.current) return;
      notifyAfterInvite.current = false;
      let cancelled = false;
      // A screen pushed while the sheet is still leaving does not open.
      const timer = setTimeout(() => {
        // Once per install, and only while the phone has not been asked
        // (`app/notify.tsx`); otherwise the plain question, if it is still open.
        void claimPushExplainer().then((explain) => {
          if (cancelled) return;
          if (!explain) {
            askForPushOnce();
            return;
          }
          router.push({ pathname: '/notify', params: { role: 'host', eventName: eventName ?? '' } });
        });
      }, Group.inviteAfterMs);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [eventName, router])
  );

  /*
    The automatic start (2026-11-28): while one is planned, the event is read
    again every few seconds — for the countdown, for a start moved in the
    settings sheet, and to follow the event into the camera when the server
    starts it.
  */
  const plannedStart = event?.status === 'setup' ? event.starts_at : null;
  useEffect(() => {
    if (!liveEventId || !plannedStart) return;
    const timer = setInterval(() => {
      getEvent(liveEventId)
        .then((fresh) => {
          if (fresh.status === 'setup') setState({ kind: 'ready', event: fresh });
          else router.replace({ pathname: '/(capture)/camera', params: { eventId: fresh.id } });
        })
        .catch(() => {});
    }, Group.startPollMs);
    return () => clearInterval(timer);
  }, [liveEventId, plannedStart, router]);

  const handleStart = useCallback(async () => {
    if (!event || starting) return;

    setStarting(true);
    setError(null);

    try {
      await startEvent(event.id);
      router.replace({ pathname: '/(capture)/camera', params: { eventId: event.id } });
    } catch (e) {
      setError(
        e instanceof Error && e.message.toLowerCase().includes('already ended')
          ? t('host.alreadyEnded')
          : t('host.startFailed')
      );
      setStarting(false);
    }
  }, [event, starting, router]);

  /** The start cannot be undone, and it locks the missions: ask first. */
  const confirmStart = useCallback(() => {
    if (!event || starting) return;
    const missions = event.missions_per_guest != null;
    Alert.alert(
      t('host.startTitle'),
      missions ? t('host.startBodyMissions') : t('host.startBody'),
      [
        { text: t('host.notYet'), style: 'cancel' },
        { text: t('host.start'), onPress: () => void handleStart() },
      ]
    );
  }, [event, starting, handleStart]);

  const shown = members.map((m) => ({ id: m.user_id, name: m.display_name }));
  const count = shown.length;
  /** `max_members` is a hard cap: `join_event()` refuses the next guest. */
  const capacity = event?.max_members ?? 0;
  const spotsLeft = Math.max(capacity - count, 0);

  const starts = plannedStart ? new Date(plannedStart) : null;
  const startsIn = starts ? formatTimeUntil(starts) : null;

  // Off, and still time to plan them: the row invites instead of reporting.
  const offerMissions =
    event != null && event.missions_per_guest == null && event.status === 'setup';

  return (
    <Screen transparent style={styles.screen}>
      <ScreenHeader
        style={styles.header}
        right={
          event ? (
            // Both open a sheet over this screen (2026-11-28, the user): what
            // was set while creating, and the invite.
            <View style={styles.headerButtons}>
              <CircleIconButton
                icon="settings"
                accessibilityLabel={t('host.settingsTitle')}
                onPress={() =>
                  router.push({ pathname: '/(host)/event-settings', params: { eventId: event.id } })
                }
              />
              <CircleIconButton
                materialIcon="qrcode"
                accessibilityLabel={t('host.showQr')}
                onPress={() => openInvite(event.id)}
              />
            </View>
          ) : undefined
        }
      />

      {/*
        A viewfinder (2026-11-28, the user: no "Your group" heading, something
        of LEFT's own — the landing's frame marks): the event's name at its top
        edge beside a waiting light, the number of people who joined in the
        middle, what is left of the group under it.
      */}
      <View style={styles.finder}>
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />

        <View style={styles.tag}>
          <WaitingLight on={state.kind === 'ready'} />
          <Label small numberOfLines={1} style={styles.tagText}>
            {event?.name ?? ' '}
          </Label>
        </View>

        {/*
          Three states, and they have to look different from each other: still
          loading, failed, and the people — held back until the list is real.
        */}
        {state.kind === 'loading' || (state.kind === 'ready' && roster === null) ? (
          <ActivityIndicator size="small" color={Colors.textMuted} />
        ) : state.kind === 'error' || roster === null ? (
          <Body small color={Colors.textDim} style={styles.centered}>
            {t('host.groupLoadFailed')}
          </Body>
        ) : (
          <>
            {/* Who joined, as bubbles around the centre (the user, 2026-11-28). */}
            <MemberBubbles members={shown} seed={roster.seed} />

            <View style={styles.finderFoot}>
              {/* Alone on the list: a line says that this is waiting, not broken. */}
              {count <= 1 ? (
                <View style={styles.waitingLine}>
                  <Body small color={Colors.textDim}>
                    {t('host.waitingForMembers').replace(/[.…\s]+$/, '')}
                  </Body>
                  <WaitingDots />
                </View>
              ) : null}
              {/*
                The size is a real limit — it is what the host paid for, and
                `join_event()` refuses whoever comes after the last spot.
              */}
              <StatusPill
                label={
                  isUnlimitedGroup(capacity)
                    ? t('host.joinedBadgeUnlimited', { count })
                    : t('host.joinedBadge', { count, capacity })
                }
                dotColor={spotsLeft === 0 ? Colors.gold : Colors.green}
              />
            </View>
          </>
        )}
      </View>

      {/*
        When the event starts by itself (2026-11-28, the user). The button
        under it still starts it at once.
      */}
      {starts && startsIn ? (
        <View style={styles.startLine}>
          <Feather name="clock" size={Group.start.icon} color={Colors.textMuted} />
          <View style={styles.startText}>
            <Text style={styles.startTitle}>{t('host.startsAuto', { until: startsIn })}</Text>
            <Text style={styles.startWhen}>
              {formatEndDate(starts)} · {formatEndTime(starts)}
            </Text>
          </View>
        </View>
      ) : null}

      {/*
        Missions (2026-11-17). Here, just above the start, because the start is
        what deals them and locks the list: the last thing to check before the
        tap. Opens read-only once the event is running.

        While they are off and the event has not started, the row is an
        invitation with an example (2026-11-28, the user: 05.1 no longer asks,
        so this is where a host learns missions exist).
      */}
      {event ? (
        <PressScale
          accessibilityRole="button"
          accessibilityLabel={
            offerMissions
              ? `${t('missions.rowAddTitle')}. ${t('missions.rowAddExample')}`
              : t('missions.rowA11y', { status: missionsStatus(event.missions_per_guest) })
          }
          onPress={() => {
            // Off: the screen draws its mock from this event at once (only the
            // host is on 10). On, it waits for the list rather than show it empty.
            if (event.missions_per_guest === null) handMissionsEvent(event, event.host_id);
            router.push({ pathname: '/(host)/missions', params: { eventId: event.id } });
          }}
          scale={Press.cardScale}
          style={styles.missions}>
          <View style={styles.missionsBadge}>
            <Feather
              name="target"
              size={MissionsEditor.entry.iconSize}
              color={offerMissions ? Colors.text : Colors.textMuted}
            />
          </View>
          <View style={styles.missionsText}>
            <Text style={styles.missionsLabel}>
              {offerMissions ? t('missions.rowAddTitle') : t('missions.title')}
            </Text>
            <Text style={styles.missionsStatus} numberOfLines={2}>
              {offerMissions
                ? t('missions.rowAddExample')
                : missionsStatus(event.missions_per_guest)}
            </Text>
          </View>
          <Feather
            name={offerMissions ? 'plus' : 'chevron-right'}
            size={MissionsEditor.entry.chevronSize}
            color={offerMissions ? Colors.text : Colors.textFaint}
          />
        </PressScale>
      ) : null}

      {error ? (
        <Body small color={Colors.textMuted} style={styles.error}>
          {error}
        </Body>
      ) : null}

      <PillButton
        label={
          starting ? t('host.starting') : startsIn ? t('host.startNow') : t('host.startEvent')
        }
        icon="camera"
        disabled={!event || starting}
        onPress={confirmStart}
      />
    </Screen>
  );
}

/** The small light beside the event's name: breathing while guests can join. */
function WaitingLight({ on }: { on: boolean }) {
  const reduceMotion = useReducedMotion();
  const dim = useSharedValue(1);
  useEffect(() => {
    if (!on || reduceMotion) {
      dim.value = 1;
      return;
    }
    dim.value = withRepeat(withTiming(F.lightDim, { duration: F.lightMs }), -1, true);
  }, [on, reduceMotion, dim]);
  const style = useAnimatedStyle(() => ({ opacity: on ? dim.value : F.lightDim }));
  return <Animated.View style={[styles.light, style]} />;
}

/** Three dots lighting up one after another: the wait is alive. */
function WaitingDots() {
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (reduceMotion) return;
    turn.value = withRepeat(withTiming(3, { duration: F.dots.ms }), -1, false);
  }, [reduceMotion, turn]);
  return (
    <View style={styles.dots}>
      <Dot index={0} turn={turn} />
      <Dot index={1} turn={turn} />
      <Dot index={2} turn={turn} />
    </View>
  );
}

function Dot({ index, turn }: { index: number; turn: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    // Brightest when the turn passes this dot, dim otherwise.
    const distance = Math.abs(((turn.value - index + 4.5) % 3) - 1.5);
    return { opacity: F.dots.dim + (1 - F.dots.dim) * Math.max(0, 1 - distance) };
  });
  return <Animated.View style={[styles.dot, style]} />;
}

const F = Group.finder;

const styles = StyleSheet.create({
  screen: {
    paddingBottom: Group.paddingBottom,
  },
  header: {
    marginBottom: Group.headerGap,
  },
  headerButtons: {
    flexDirection: 'row',
    gap: Group.headerButtonGap,
  },
  // The frame: grows with the screen, its marks at the four corners.
  finder: {
    flex: 1,
    minHeight: F.minHeight,
    alignItems: 'center',
    paddingTop: F.bodyTop,
    marginBottom: F.bottom,
  },
  corner: {
    position: 'absolute',
    width: F.arm,
    height: F.arm,
    borderColor: F.color,
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: F.stroke, borderLeftWidth: F.stroke },
  cornerTR: { top: 0, right: 0, borderTopWidth: F.stroke, borderRightWidth: F.stroke },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: F.stroke, borderLeftWidth: F.stroke },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: F.stroke, borderRightWidth: F.stroke },
  tag: {
    position: 'absolute',
    top: F.tagInset,
    left: F.tagInset + F.arm,
    right: F.tagInset + F.arm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: F.tagGap,
  },
  tagText: {
    flexShrink: 1,
  },
  light: {
    width: F.light,
    height: F.light,
    borderRadius: F.light / 2,
    backgroundColor: Colors.green,
  },
  // The badge, and the waiting line over it, at the frame's lower edge.
  finderFoot: {
    alignItems: 'center',
    gap: F.footGap,
    paddingBottom: F.footInset,
  },
  waitingLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: F.dots.gap,
  },
  dots: {
    flexDirection: 'row',
    gap: F.dots.gap,
  },
  dot: {
    width: F.dots.size,
    height: F.dots.size,
    borderRadius: F.dots.size / 2,
    backgroundColor: Colors.textDim,
  },
  centered: {
    textAlign: 'center',
  },
  startLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Group.start.gap,
    marginBottom: Group.start.bottom,
  },
  startText: {
    alignItems: 'flex-start',
  },
  startTitle: {
    ...Typography.settingsRow,
    color: Colors.textStrong,
  },
  startWhen: {
    ...Typography.metaMd,
    color: Colors.textFaint,
  },
  missions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: MissionsEditor.entry.gap,
    paddingVertical: MissionsEditor.entry.paddingY,
    paddingHorizontal: MissionsEditor.entry.paddingX,
    borderRadius: MissionsEditor.entry.radius,
    borderWidth: 1,
    borderColor: MissionsEditor.card.border,
    backgroundColor: MissionsEditor.card.bg,
    marginBottom: MissionsEditor.entry.marginBottom,
  },
  missionsBadge: {
    width: MissionsEditor.entry.badge,
    height: MissionsEditor.entry.badge,
    borderRadius: MissionsEditor.entry.badge / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: MissionsEditor.entry.badgeBg,
  },
  missionsText: {
    flex: 1,
    gap: MissionsEditor.entry.textGap,
  },
  missionsLabel: {
    ...Typography.settingsRow,
    color: Colors.textStrong,
  },
  missionsStatus: {
    ...Typography.metaMd,
    color: Colors.textFaint,
  },
  error: {
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
});
