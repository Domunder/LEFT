/**
 * "Keep your moments" — the prompt that turns a guest into an account.
 *
 * This is the end-of-film sign-in CLAUDE.md's Open Gaps assign to screens 14/15.
 * A guest never signs up: they tap an invite link, type a name on 11 and film.
 * That identity is an anonymous `auth.users` row whose session lives only in this
 * device's AsyncStorage — clear the app data and their membership, their clips
 * and every film they appear in become unreachable.
 *
 * `linkIdentity()` attaches a provider to the *same* user id, so all of it
 * survives. Signing them in as a fresh user instead would strand it, which is
 * why this links rather than signs in.
 *
 * **The ordering is the point.** The prompt comes after the film, not before it:
 * a guest has a reason to keep something only once there is something to keep.
 *
 * This is the *fallback*. The offer a guest actually meets is `(auth)/keep`, the
 * screen 14 replaces onto the moment their film turns ready; this panel is for a
 * guest who reaches the library some other way, and the dismissal is shared so
 * declining either one silences both.
 *
 * Not in the artboard, which draws no such panel — flagged in CLAUDE.md.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthButton } from './auth-button';
import { GlassPanel } from './glass-panel';
import { Body, Caption, Label } from './typography';
import { Colors, Films, Radii, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import type { Href } from 'expo-router';

import { offerAccountSwitch } from '@/lib/account-switch';
import {
  isIdentityInUse,
  isSignInCancelled,
  linkIdentity,
  NATIVE_AUTH_UNAVAILABLE,
  SHOWS_APPLE,
} from '@/lib/auth';

type Provider = 'google' | 'apple';

type KeepYourFilmProps = {
  /** Called once linking succeeds — the caller re-reads the session to dismiss this. */
  onLinked: () => void;
  /**
   * Called after the guest switched to the account their provider already had —
   * a different user, so the caller must reload or go to `href`.
   */
  onSwitched: (href: Href) => void;
  onDismiss: () => void;
};

export function KeepYourFilm({ onLinked, onSwitched, onDismiss }: KeepYourFilmProps) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handle(provider: Provider) {
    if (busy) return;
    setBusy(provider);
    setError(null);

    try {
      await linkIdentity(provider);
      onLinked();
    } catch (e) {
      // The provider already has an account: offer it instead (lib/account-switch.ts).
      if (isIdentityInUse(e)) {
        try {
          const href = await offerAccountSwitch(e);
          if (href) onSwitched(href);
        } catch (switchError) {
          if (!isSignInCancelled(switchError)) setError(t('errors.signInFailed'));
        }
        return;
      }
      // Backing out of a native sheet is not a failure — leaving an error banner
      // behind for a dismissed sheet reads as broken. Same call 06 makes.
      if (!isSignInCancelled(e)) {
        setError(t('errors.signInFailed'));
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <GlassPanel radius={Radii.card} contentStyle={styles.content}>
      <View style={styles.headingRow}>
        <Label small>{t('auth.keepPanelTitle')}</Label>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('auth.dismiss')}
          onPress={onDismiss}
          hitSlop={Spacing.md}
          style={({ pressed }) => pressed && styles.pressed}>
          <Caption color={Colors.textFaint}>{t('common.notNow')}</Caption>
        </Pressable>
      </View>

      <Body small style={styles.copy}>
        {t('auth.keepPanelBody')}
      </Body>

      <View style={styles.buttons}>
        <AuthButton
          label="Google"
          icon="google"
          onPress={() => void handle('google')}
          disabled={NATIVE_AUTH_UNAVAILABLE || busy !== null}
          busy={busy === 'google'}
        />
        {SHOWS_APPLE && (
          <AuthButton
            label="Apple"
            icon="apple"
            onPress={() => void handle('apple')}
            disabled={NATIVE_AUTH_UNAVAILABLE || busy !== null}
            busy={busy === 'apple'}
          />
        )}
      </View>

      {error ? (
        <Caption color={Colors.textMuted} style={styles.note}>
          {error}
        </Caption>
      ) : NATIVE_AUTH_UNAVAILABLE ? (
        <Caption style={styles.note}>
          {'Google and Apple sign-in need a development build — see docs/social-sign-in.md.'}
        </Caption>
      ) : null}
    </GlassPanel>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  copy: {
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  buttons: {
    flexDirection: 'row',
    gap: Films.header.buttonGap,
  },
  note: {
    marginTop: Spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
});
