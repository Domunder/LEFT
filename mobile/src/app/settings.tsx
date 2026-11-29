/**
 * 20 · Settings.
 *
 * Reached from the gear on 15/16. Everything on it is real: the profile card
 * reads the live session, Log Out actually signs out, the legal rows open the
 * screens that exist, and both switches persist per user and gate what the
 * server sends to this phone.
 *
 * Deviations from the artboard, all deliberate:
 *
 *  - **a guest variant the artboard does not draw.** The card shows a name and an
 *    email; an anonymous user has neither, and the app's whole guest model is
 *    that they never had to sign up. Drawing a blank line or inventing an
 *    address would be the one thing this screen must not do. They get "Guest"
 *    and a sentence about where their films live, which is also the honest place
 *    to say it — 15's "Keep your films" panel makes the offer, this states the fact.
 *  - **two legal rows, where the artboard draws one.** It reads "Terms & Privacy
 *    Policy", and one row cannot open two routes. Both `(legal)/terms` and
 *    `(legal)/privacy` exist and are linked separately from Landing and 06, so
 *    they are linked separately here.
 *  - **Log Out confirms first.** The artboard fires on one tap. For a guest that
 *    is destructive in the strict sense: an anonymous session is the only key to
 *    their films, and signing out of one is not reversible. The confirmation says
 *    so in as many words when there is no account to come back to.
 *  - **the screen scrolls.** The artboard is a fixed 844pt frame with a trailing
 *    spacer. With three Account rows it still fits on a modern phone and does not
 *    on a small one, and a settings screen that cuts off its own Log Out is worse
 *    than one that scrolls.
 *  - **no version string**, as drawn. Conventional on a settings screen and worth
 *    revisiting, but the artboard draws none and there is nothing to put in it.
 *
 * `design/README.md` promises an "event management" group. The prototype draws no
 * such thing, and the prototype wins.
 *
 * The glow is mounted here rather than by a layout, unlike (library) and (host):
 * `settings` is a top-level route with no group of its own, and moving it into
 * one to gain a layout would touch the root Stack and 16's navigation for the
 * sake of one light. Same three-part setup, in one file.
 */

import type { Session } from '@supabase/supabase-js';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AmbientGlow } from '@/components/ui/ambient-glow';
import { CircleIconButton } from '@/components/ui/circle-back-button';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { PressScale } from '@/components/ui/press-scale';
import { Screen } from '@/components/ui/screen';
import { SettingsGroup, SettingsListRow } from '@/components/ui/settings-group';
import { useToast } from '@/components/ui/toast-host';
import { ToggleSwitch } from '@/components/ui/toggle-switch';
import { Body, Display } from '@/components/ui/typography';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScrollEdged } from '@/components/ui/scroll-edge';
import { EMAIL as SUPPORT_EMAIL } from '@/constants/legal';
import { APP_STORE_REVIEW_URL } from '@/constants/store';
import { Colors, Press, RateStars, ScrollEdge as Edge, Settings as S } from '@/constants/theme';
import { Typography } from '@/constants/typography';
import {
  getLanguageChoice,
  LANGUAGE_FLAGS,
  LANGUAGE_NAMES,
  t,
} from '@/i18n';
import { ANALYTICS_CONFIGURED, isAnalyticsEnabled, setAnalyticsEnabled } from '@/lib/analytics';
import { getSession, isAnonymous, resolveDisplayName, signOut } from '@/lib/auth';
import { initialsFor, restorePurchases } from '@/lib/events';
import { identify, PURCHASES_UNAVAILABLE, restore } from '@/lib/purchases';
import {
  DEFAULT_PREFS,
  readPrefs,
  writePref,
  type NotificationPrefs,
} from '@/lib/notification-prefs';
import { haptic } from '@/lib/haptics';
import { pushPermission, syncPush } from '@/lib/push';
import { markRatedInSettings } from '@/lib/review';

/** What the profile card shows, once the session has been read. */
type Profile = {
  name: string;
  initials: string;
  /** An email, or the sentence a guest gets instead. */
  detail: string;
  guest: boolean;
};

/**
 * Three real cases, and the third is the one the artboard has no answer for.
 *
 * A signed-in user with no resolvable name is not hypothetical: Apple hands over
 * a name exactly once and a private-relay address is unusable as a fallback, so
 * `resolveDisplayName` returning null is the documented outcome of a Hide My
 * Email sign-in. They still have an email worth showing.
 */
function profileFrom(session: Session | null): Profile | null {
  const user = session?.user;
  if (!user) return null;

  if (isAnonymous(user)) {
    // The name they gave on 11 (kept on the account), else "Guest".
    const known = resolveDisplayName(user);
    return {
      name: known ?? t('common.guest'),
      initials: known ? initialsFor(known) : '?',
      detail: t('settings.guestDetail'),
      guest: true,
    };
  }

  const name = resolveDisplayName(user) ?? t('common.you');

  return {
    name,
    initials: initialsFor(name),
    detail: user.email ?? '',
    guest: false,
  };
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const toast = useToast();

  /*
    Rate LEFT (2026-11-29, the user): the stars fill up to the one tapped, and
    the App Store's own review page opens with the stars already there to
    give. Apple does not let an app hand its rating over — the review is
    written and sent in the App Store.
  */
  const [stars, setStars] = useState(0);
  const rate = (n: number) => {
    haptic.select();
    setStars(n);
    void markRatedInSettings();
    setTimeout(() => {
      void Linking.openURL(APP_STORE_REVIEW_URL).catch(() => undefined);
    }, RateStars.openAfterMs);
  };

  const [session, setSession] = useState<Session | null>(null);
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);
  const [restoring, setRestoring] = useState(false);
  const [usageData, setUsageData] = useState(true);

  /*
    On focus rather than on mount: linking an identity from 15's prompt changes
    the session without unmounting this screen, and a stale card would still read
    "Guest" after someone had just signed in.
  */
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      async function load() {
        try {
          const enabled = await isAnalyticsEnabled();
          if (!cancelled) setUsageData(enabled);

          const current = await getSession();
          if (cancelled) return;
          setSession(current);

          if (current?.user) {
            const loaded = await readPrefs(current.user.id);
            if (!cancelled) setPrefs(loaded);
          }
        } catch {
          // The screen is still usable signed-out; the card simply stays empty.
        }
      }

      void load();
      return () => {
        cancelled = true;
      };
    }, [])
  );

  const languageChoice = getLanguageChoice();

  /** A wheel in a native sheet (`language-sheet`), each language with its flag. */
  function pickLanguage() {
    router.push('/language-sheet');
  }

  const profile = profileFrom(session);
  const userId = session?.user?.id;

  /*
    Optimistic. The switch is flipped in state first and persisted after, and a
    storage failure is swallowed rather than reverted — the same posture
    prompt-dismissal takes. A switch that springs back under the finger because
    AsyncStorage hiccuped reads as a broken control, and the preference holds for
    this session regardless.
  */
  const setPref = useCallback(
    (key: keyof NotificationPrefs, value: boolean) => {
      setPrefs((previous) => ({ ...previous, [key]: value }));
      if (!userId) return;

      void (async () => {
        await writePref(userId, key, value);

        /*
          The server sends, so the server has to hear about it. Switching one on
          is also a fair moment for the system prompt if it was never shown —
          the user has just asked for exactly this. After a refusal only the
          system settings can help, and saying so beats a switch that is on and
          does nothing.
        */
        // Read before asking: someone who has just said no to the system prompt
        // does not need a second dialog about it a moment later.
        const refusedEarlier = (await pushPermission()) === 'denied';
        const status = await syncPush({ ask: value });

        if (value && refusedEarlier && status === 'denied') {
          Alert.alert(
            t('settings.pushOffTitle'),
            t('settings.pushOffBody'),
            [
              { text: t('common.notNow'), style: 'cancel' },
              { text: t('common.openSettings'), onPress: () => void Linking.openSettings() },
            ]
          );
        }
      })();
    },
    [userId]
  );

  /**
   * Restore Purchases — required for any app selling in-app purchases.
   *
   * Two halves, and both are needed. `restore()` re-syncs the store's receipts
   * up to RevenueCat; `restorePurchases()` then asks the server to write what
   * RevenueCat holds into `public.purchases`. Skipping the second half is the
   * compliance-theatre version — RevenueCat validates receipts but explicitly
   * does not track whether a *consumable* has been spent, so a reinstalled
   * device with perfect receipts still has no rows here and would be charged
   * again for an event it already owns.
   *
   * `identify()` first, always. Without it the receipts land on an anonymous
   * RevenueCat id and the ledger rows match nobody — the failure docs/payments.md
   * lists as "$RCAnonymousID in the ledger".
   */
  const handleRestore = useCallback(async () => {
    if (restoring) return;

    if (PURCHASES_UNAVAILABLE) {
      toast.show({
        initials: '!',
        title: t('settings.purchasesNeedApp'),
        message: t('settings.purchasesNeedAppBody'),
      });
      return;
    }

    if (!userId) {
      toast.show({ initials: '!', title: t('settings.signInToRestore') });
      return;
    }

    setRestoring(true);
    try {
      await identify(userId);
      await restore();
      const count = await restorePurchases();

      toast.show({
        initials: '✓',
        title: count > 0 ? t('settings.restored', { count }) : t('settings.nothingToRestore'),
        message: count > 0 ? t('settings.restoredBody') : undefined,
      });
    } catch {
      toast.show({
        initials: '!',
        title: t('settings.restoreFailed'),
        message: t('common.checkConnection'),
      });
    } finally {
      setRestoring(false);
    }
  }, [restoring, userId, toast]);

  const handleLogOut = useCallback(() => {
    const guest = profile?.guest ?? false;

    Alert.alert(
      t('settings.logOutTitle'),
      guest ? t('settings.logOutGuestBody') : t('settings.logOutBody'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('settings.logOut'),
          style: 'destructive',
          onPress: () => {
            void signOut()
              // `replace`, not `push`: a back gesture must not return to a
              // signed-out settings screen holding the previous user's card.
              .then(() => router.replace('/'))
              .catch(() => {
                Alert.alert(t('settings.logOutFailed'), t('common.checkConnection'));
              });
          },
        },
      ]
    );
  }, [profile, router]);

  return (
    <View style={styles.root}>
      <AmbientGlow preset="settings" />

      <Screen transparent style={styles.screen}>
        {/* Outside the list: inside it, the top edge's fade lay over the button. */}
        <View style={styles.header}>
          <CircleIconButton
            icon="chevron-left"
            variant="flat"
            accessibilityLabel={t('common.back')}
            onPress={() => router.back()}
          />
        </View>
        <ScrollEdged bottomInset={insets.bottom}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}>
          <Display size="md" style={styles.headline}>
            {t('settings.title')}
          </Display>

          {profile ? (
            // Anyone's name can be changed here (`name-sheet`) — a guest's
            // too since 2026-11-29 (the user): it rewrites every moment's roster.
            <PressScale
              accessibilityRole="button"
              accessibilityLabel={t('settings.nameEditA11y', { name: profile.name })}
              scale={Press.cardScale}
              onPress={() => router.push('/name-sheet')}
              style={styles.profile}>
              <View style={styles.avatar}>
                <Text style={styles.initials}>{profile.initials}</Text>
              </View>

              <View style={styles.profileCopy}>
                <Text style={styles.name}>{profile.name}</Text>
                {profile.detail ? (
                  <Text style={styles.detail} numberOfLines={2}>
                    {profile.detail}
                  </Text>
                ) : null}
              </View>
              <Feather name="edit-2" size={S.profile.editIcon} color={Colors.textFaint} />
            </PressScale>
          ) : null}

          <SettingsGroup title={t('settings.language')}>
            {/*
              1.3.0. A wheel in a native sheet (2026-11-28, the user; it was
              the system's action sheet). Picking one remounts the app's tree
              (root layout), which is how every screen behind this one changes.
            */}
            <SettingsListRow icon="globe" label={t('settings.languageRow')} onPress={pickLanguage}>
              <Text style={styles.value}>
                {languageChoice
                  ? `${LANGUAGE_FLAGS[languageChoice]}  ${LANGUAGE_NAMES[languageChoice]}`
                  : t('settings.languageSystem')}
              </Text>
            </SettingsListRow>
          </SettingsGroup>

          <SettingsGroup title={t('settings.notifications')}>
            {/*
              All are honoured by the server, per device: the choice travels
              with the push token (lib/push.ts) and `notification_recipients()`
              (`join_notice_recipients()` for the third) leaves this phone out
              of a kind that is switched off.
            */}
            <SettingsListRow icon="image" label={t('settings.notifyDeveloped')}>
              <ToggleSwitch
                value={prefs.developed}
                onValueChange={(next) => setPref('developed', next)}
                accessibilityLabel={t('settings.notifyDevelopedA11y')}
              />
            </SettingsListRow>

            <SettingsListRow icon="clock" label={t('settings.notifyReminder')}>
              <ToggleSwitch
                value={prefs.reminder}
                onValueChange={(next) => setPref('reminder', next)}
                accessibilityLabel={t('settings.notifyReminderA11y')}
              />
            </SettingsListRow>

            {/* Only a host ever gets this one; the server batches it. */}
            <SettingsListRow icon="user-plus" label={t('settings.notifyJoins')}>
              <ToggleSwitch
                value={prefs.joins}
                onValueChange={(next) => setPref('joins', next)}
                accessibilityLabel={t('settings.notifyJoinsA11y')}
              />
            </SettingsListRow>
          </SettingsGroup>

          {/*
            Not on the artboard. The privacy policy names this switch as the way
            to object to usage statistics, so it has to exist wherever they are
            collected — and only there: without a key nothing is sent and a
            switch would be decoration.
          */}
          {ANALYTICS_CONFIGURED ? (
            <SettingsGroup title={t('settings.privacy')}>
              <SettingsListRow icon="bar-chart-2" label={t('settings.shareUsage')}>
                <ToggleSwitch
                  value={usageData}
                  onValueChange={(next) => {
                    setUsageData(next);
                    void setAnalyticsEnabled(next);
                  }}
                  accessibilityLabel={t('settings.shareUsageA11y')}
                />
              </SettingsListRow>
            </SettingsGroup>
          ) : null}

          <SettingsGroup title={t('settings.help')}>
            {Platform.OS === 'ios' ? (
              <SettingsListRow icon="star" label={t('settings.rate')}>
                <View style={styles.stars} accessibilityRole="adjustable">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Pressable
                      key={n}
                      hitSlop={RateStars.hitSlop}
                      accessibilityRole="button"
                      accessibilityLabel={t('settings.rateStars', { count: n })}
                      onPress={() => rate(n)}>
                      <FontAwesome
                        name={n <= stars ? 'star' : 'star-o'}
                        size={RateStars.size}
                        color={n <= stars ? RateStars.on : RateStars.off}
                      />
                    </Pressable>
                  ))}
                </View>
              </SettingsListRow>
            ) : null}
            {/* 1.3.0: opens the mail app; a phone without one is told the address. */}
            <SettingsListRow
              icon="mail" label={t('settings.contactSupport')}
              onPress={() => {
                Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() =>
                  Alert.alert(
                    t('settings.contactSupport'),
                    t('settings.contactAddress', { email: SUPPORT_EMAIL })
                  )
                );
              }}
            />
          </SettingsGroup>

          <SettingsGroup title={t('settings.account')}>
            <SettingsListRow
              icon="file-text" label={t('settings.terms')}
              onPress={() => router.push('/(legal)/terms')}
            />
            <SettingsListRow
              icon="shield" label={t('settings.privacyPolicy')}
              onPress={() => router.push('/(legal)/privacy')}
            />
            {/*
              Required for any app selling in-app purchases, and genuinely needed
              after a reinstall — see `handleRestore`. The spinner sits in the
              control slot a toggle would occupy.
            */}
            <SettingsListRow
              icon="refresh-cw" label={restoring ? t('settings.restoring') : t('settings.restore')}
              disabled={restoring}
              onPress={() => void handleRestore()}>
              {restoring ? <ActivityIndicator size="small" color={Colors.textMuted} /> : null}
            </SettingsListRow>
            <SettingsListRow icon="log-out" label={t('settings.logOut')} destructive onPress={handleLogOut} />
            {/*
              Apple 5.1.1(v). A sheet rather than 20's own Alert pattern: the
              consequences take three lines to state honestly, which is more than
              an alert gets read for.
            */}
            <SettingsListRow
              icon="trash-2" label={t('settings.deleteAccount')}
              destructive
              onPress={() => router.push('/(modals)/delete-account')}
            />
          </SettingsGroup>

          {!profile ? (
            <Body small color={Colors.textDim}>
              {t('settings.notSignedIn')}
            </Body>
          ) : null}
        </ScrollView>
        </ScrollEdged>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  stars: {
    flexDirection: 'row',
    gap: RateStars.gap,
  },
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  screen: {
    // The ScrollView owns the bottom padding, so the safe area must not add its own.
    paddingBottom: 0,
  },
  content: {
    flexGrow: 1,
    // Room for the top edge's fade, now that the header stands above the list.
    paddingTop: S.backGap,
    paddingBottom: Math.max(S.paddingBottom, Edge.bottom),
  },
  // Fixed above the list, in front of its fading top edge.
  header: {
    flexDirection: 'row',
  },
  headline: {
    marginBottom: S.headlineGap,
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.profile.gap,
    paddingVertical: S.profile.paddingY,
    paddingHorizontal: S.profile.paddingX,
    borderRadius: S.profile.radius,
    borderWidth: 1,
    borderColor: S.group.border,
    backgroundColor: S.group.bg,
    marginBottom: S.profile.marginBottom,
  },
  /** A circle, where 18's toast avatar is a rounded rect. Both as drawn. */
  avatar: {
    width: S.profile.avatarSize,
    height: S.profile.avatarSize,
    borderRadius: S.profile.avatarSize / 2,
    backgroundColor: S.profile.avatarBg,
    borderWidth: 1,
    borderColor: S.profile.avatarBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    ...Typography.initialsMd,
    color: Colors.textStrong,
  },
  profileCopy: {
    flex: 1,
    minWidth: 0,
    gap: S.profile.emailGap,
  },
  name: {
    ...Typography.titleMd,
    color: Colors.text,
  },
  detail: {
    ...Typography.metaMd,
    color: Colors.textFaint,
  },
  /** The current choice at the end of a row (Language). */
  value: {
    ...Typography.metaMd,
    color: Colors.textFaint,
  },
});
