/**
 * Event settings — **a list** (2026-11-28, the user, replacing the one long
 * sheet of pills and steps: "just make a list where you then can go to a
 * screen … to again set this things"). For the host; opened from 10's
 * settings button and a moment's menu.
 *
 * Each row names a value and what it is now, and opens the screen that set
 * it while creating — the same one, in edit mode (`lib/event-edit.ts`):
 *
 *  - **Name** — typed here, saved when the field is left.
 *  - **Start and end** — 04's calendar. The automatic start only before the
 *    event runs.
 *  - **Look** — 03, before the start only (it is baked into every JPEG).
 *  - **Group and roll** — 05.1. A plan the event has not paid for costs the
 *    difference; once the event runs both can only grow.
 *  - **Photos show** — 04.2, before the start only.
 *  - **Invitation image** — the designer (`(host)/cover`).
 *  - **Guest book** — a switch, at any time.
 *
 * A row the server would refuse is dimmed and says why under the list.
 * Everything is enforced by the server; a guest who reached this route would
 * be refused by every call. Deleting stays in the moment's menu.
 *
 * A full screen, not a sheet (my call, flagged): a screen pushed from a
 * native sheet opens inside that sheet.
 */

import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { PressScale } from '@/components/ui/press-scale';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Spinner } from '@/components/ui/spinner';
import { TextField } from '@/components/ui/text-field';
import { ToggleSwitch } from '@/components/ui/toggle-switch';
import { Body, Caption, Display } from '@/components/ui/typography';
import { lookName } from '@/constants/looks';
import { Colors, ScrollEdge as Edge, EventSettings as T, Press, SettingsThumb } from '@/constants/theme';
import { ScrollEdged } from '@/components/ui/scroll-edge';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EventCoverImage } from '@/components/ui/event-cover-image';
import { Typography } from '@/constants/typography';
import { t, type TKey } from '@/i18n';
import { messageFor } from '@/lib/auth-errors';
import { formatEndDate, formatEndTime } from '@/lib/event-end';
import { draftFromEvent } from '@/lib/event-edit';
import {
  getEvent,
  getPlanQuote,
  isDeveloped,
  renameEvent,
  revealModeOf,
  type Event,
  type RevealMode,
} from '@/lib/events';
import { setEventGuestbook } from '@/lib/guestbook';
import { listMembers, photoAccessOf, setEventPhotoAccess } from '@/lib/events';
import { haptic } from '@/lib/haptics';
import { useOnboarding } from '@/lib/onboarding-draft';
import { useConfirmDelete } from '@/hooks/use-moment-actions';
import { isUnlimitedGroup, rollNumeral } from '@/lib/roll';

const REVEAL_KEYS: Record<RevealMode, TKey> = {
  end: 'onboarding.revealEnd',
  delayed: 'onboarding.revealDelayed',
  live: 'onboarding.revealLive',
};

export default function EventSettingsScreen() {
  const router = useRouter();
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  const { patch, reset } = useOnboarding();

  const insets = useSafeAreaInsets();
  const [event, setEvent] = useState<Event | null>(null);
  const [name, setName] = useState('');
  const [unlocked, setUnlocked] = useState({ level: 0, paid: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Set when a row opened an edit screen: the draft is cleared on the way back. */
  const leftToEdit = useRef(false);

  /*
    On every return to the list: the event again, so each row shows what an
    edit screen just saved, and the draft cleared, so the next new event does
    not start with this one's answers.
  */
  useFocusEffect(
    useCallback(() => {
      // Only on a return. Clearing it on any re-run wiped `draft.edit` right
      // after a row set it, and the step then went on through the whole
      // creation flow (the user, 2026-11-28).
      if (leftToEdit.current) {
        leftToEdit.current = false;
        reset();
      }
      if (!eventId) return;
      let cancelled = false;
      getEvent(eventId)
        .then((found) => {
          if (cancelled) return;
          setEvent(found);
          setName(found.name);
          // What the event has paid for, for the price on 05.1's button.
          getPlanQuote(found.id, { maxMembers: found.max_members, rollSize: found.roll_size })
            .then((quote) => {
              if (!cancelled) setUnlocked({ level: quote.unlockedLevel, paid: quote.paid });
            })
            .catch(() => undefined);
        })
        .catch((e) => {
          if (!cancelled) setError(messageFor(e));
        });
      return () => {
        cancelled = true;
      };
    }, [eventId, reset])
  );

  const confirmDelete = useConfirmDelete(() => router.replace('/(library)/films'));
  /** Delete names what goes: the roster's photos and people, read on the tap. */
  async function remove() {
    if (!event || busy) return;
    haptic.select();
    const roster = await listMembers(event.id).catch(() => []);
    confirmDelete({
      event,
      isHost: true,
      photoCount: roster.reduce((sum, m) => sum + (m.shots_taken ?? 0), 0),
      memberCount: Math.max(1, roster.length),
    });
  }

  /** Puts the event into the draft and opens the step that sets that value. */
  function edit(href: Href) {
    if (!event) return;
    haptic.select();
    leftToEdit.current = true;
    patch(draftFromEvent(event, unlocked));
    router.push(href);
  }

  async function change(run: (current: Event) => Promise<Event>) {
    if (!event || busy) return;
    setBusy(true);
    setError(null);
    try {
      setEvent(await run(event));
    } catch (e) {
      haptic.error();
      setError(messageFor(e));
    } finally {
      setBusy(false);
    }
  }

  function saveName() {
    const trimmed = name.trim();
    if (!event || trimmed === event.name) return;
    if (trimmed.length === 0) {
      setName(event.name);
      return;
    }
    void change(async (current) => {
      await renameEvent(current.id, trimmed);
      return { ...current, name: trimmed };
    });
  }

  const inSetup = event?.status === 'setup';
  const over = event ? isDeveloped(event) : false;
  const starts = event?.starts_at && inSetup ? new Date(event.starts_at) : null;
  const ends = event ? new Date(event.ends_at) : null;
  const moment = (d: Date) => `${formatEndDate(d)}, ${formatEndTime(d)}`;

  return (
    <Screen transparent>
      <ScreenHeader style={styles.header} backFallback="/(library)/films" />

      <Display size="md" style={styles.title}>
        {t('host.settingsTitle')}
      </Display>

      {!event ? (
        <View style={styles.loading}>
          {error ? (
            <Body small color={Colors.textDim}>
              {error}
            </Body>
          ) : (
            <Spinner />
          )}
        </View>
      ) : (
        // The list dissolves into the page at both edges instead of being cut
        // off there (2026-11-29, the user) — as on 20.
        <ScrollEdged bottomInset={insets.bottom}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.content}>
          <TextField
            label={t('host.settingsName')}
            value={name}
            onChangeText={setName}
            onBlur={saveName}
            onSubmitEditing={saveName}
            returnKeyType="done"
            maxLength={120}
            editable={!busy}
          />

          <View style={styles.card}>
            <Row
              icon="calendar"
              label={t('host.settingsDates')}
              value={
                ends
                  ? starts
                    ? `${moment(starts)} – ${moment(ends)}`
                    : t('guest.inviteUntil', {
                        date: formatEndDate(ends),
                        time: formatEndTime(ends),
                      })
                  : ''
              }
              disabled={over}
              onPress={() => edit('/(onboarding)/ending')}
            />
            <Row
              icon="aperture"
              label={t('host.settingsLook')}
              value={lookName(event.look)}
              disabled={!inSetup}
              onPress={() => edit('/(onboarding)/look')}
            />
            <Row
              icon="users"
              label={t('host.settingsPlan')}
              value={
                isUnlimitedGroup(event.max_members)
                  ? t('host.settingsPlanValueUnlimited', { roll: rollNumeral(event.roll_size) })
                  : t('host.settingsPlanValue', {
                      count: event.max_members,
                      roll: rollNumeral(event.roll_size),
                    })
              }
              disabled={over}
              onPress={() => edit('/(onboarding)/group-size')}
            />
            <Row
              icon="eye"
              label={t('host.settingsReveal')}
              value={t(REVEAL_KEYS[revealModeOf(event)])}
              disabled={!inSetup}
              onPress={() => edit('/(onboarding)/reveal')}
            />
            <Row
              icon="image"
              label={t('host.settingsInvitation')}
              // The picture itself, small, where the other rows say their value.
              trailing={
                <View style={styles.thumb}>
                  <EventCoverImage event={event} />
                </View>
              }
              onPress={() =>
                router.push({ pathname: '/(host)/cover', params: { eventId: event.id } })
              }
            />
            {/* Photo privacy (2026-11-29): everyone, or only the host. */}
            <View style={styles.row}>
              <Feather
                name={photoAccessOf(event) === 'host' ? 'lock' : 'unlock'}
                size={T.rowIcon}
                color={Colors.textMuted}
              />
              <View style={styles.rowText}>
                <Text style={[styles.rowLabel, styles.rowLabelStacked]}>
                  {t('host.settingsPhotoAccess')}
                </Text>
                <Text style={styles.rowValue}>
                  {photoAccessOf(event) === 'host'
                    ? t('host.settingsPhotoAccessHost')
                    : t('host.settingsPhotoAccessEveryone')}
                </Text>
              </View>
              <ToggleSwitch
                value={photoAccessOf(event) === 'everyone'}
                disabled={busy}
                accessibilityLabel={t('host.settingsPhotoAccess')}
                onValueChange={(next) =>
                  void change((current) =>
                    setEventPhotoAccess(current.id, next ? 'everyone' : 'host')
                  )
                }
              />
            </View>
            <View style={styles.row}>
              <Feather name="book-open" size={T.rowIcon} color={Colors.textMuted} />
              <Text style={styles.rowLabel}>{t('host.settingsGuestbook')}</Text>
              <ToggleSwitch
                value={event.guestbook}
                disabled={busy}
                accessibilityLabel={t('host.settingsGuestbook')}
                onValueChange={(next) =>
                  void change((current) => setEventGuestbook(current.id, next))
                }
              />
            </View>
          </View>

          {!inSetup ? (
            <Caption style={styles.note}>
              {over ? t('host.settingsEndOver') : t('host.settingsFixedNote')}
            </Caption>
          ) : null}
          {error ? (
            <Caption color={Colors.gold} style={styles.note}>
              {error}
            </Caption>
          ) : null}

          {/* Delete, last and on its own (2026-11-29, the user). */}
          <View style={[styles.card, styles.deleteCard]}>
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={t('library.menuDelete')}
              disabled={busy}
              onPress={() => void remove()}
              style={styles.row}>
              <Feather name="trash-2" size={T.rowIcon} color={Colors.destructive} />
              <Text style={[styles.rowLabel, styles.deleteLabel]}>{t('library.menuDelete')}</Text>
            </PressScale>
          </View>
        </ScrollView>
        </ScrollEdged>
      )}
    </Screen>
  );
}

type RowProps = {
  icon: React.ComponentProps<typeof Feather>['name'];
  label: string;
  value?: string;
  disabled?: boolean;
  /** Stands before the chevron. */
  trailing?: React.ReactNode;
  onPress: () => void;
};

/** One setting: what it is, what it is now, and the way to its screen. */
function Row({ icon, label, value, disabled = false, trailing, onPress }: RowProps) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      scale={Press.cardScale}
      onPress={onPress}
      style={[styles.row, styles.rowDivider, disabled && styles.rowDisabled]}>
      <Feather name={icon} size={T.rowIcon} color={Colors.textMuted} />
      <View style={styles.rowText}>
        <Text style={[styles.rowLabel, styles.rowLabelStacked]}>{label}</Text>
        {value ? (
          <Text style={styles.rowValue} numberOfLines={2}>
            {value}
          </Text>
        ) : null}
      </View>
      {trailing}
      {disabled ? null : (
        <Feather name="chevron-right" size={T.rowIcon} color={Colors.textFaint} />
      )}
    </PressScale>
  );
}

const styles = StyleSheet.create({
  header: {
    marginBottom: T.headerGap,
  },
  title: {
    marginBottom: T.titleGap,
  },
  loading: {
    minHeight: T.loadingHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingTop: Edge.top,
    paddingBottom: Math.max(T.paddingBottom, Edge.bottom),
  },
  card: {
    marginTop: T.cardTop,
    borderRadius: T.card.radius,
    borderWidth: 1,
    borderColor: T.card.border,
    backgroundColor: T.card.bg,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: T.rowGap,
    paddingVertical: T.rowPaddingY,
    paddingHorizontal: T.card.paddingX,
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.hairlineStrong,
  },
  rowDisabled: {
    opacity: T.disabledOpacity,
  },
  rowText: {
    flex: 1,
    gap: T.valueGap,
    justifyContent: 'center',
  },
  rowLabelStacked: {
    flex: 0,
  },
  rowLabel: {
    ...Typography.settingsRow,
    color: Colors.text,
    flex: 1,
  },
  rowValue: {
    ...Typography.metaMd,
    color: Colors.textDim,
  },
  note: {
    marginTop: T.noteTop,
  },
  deleteCard: {
    marginTop: T.deleteTop,
  },
  deleteLabel: {
    color: Colors.destructive,
  },
  thumb: {
    width: SettingsThumb.size,
    height: SettingsThumb.size,
    borderRadius: SettingsThumb.radius,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSubtle,
  },
});
