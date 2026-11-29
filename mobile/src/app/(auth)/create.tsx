/**
 * Sign in to host — the gate a guest meets when they try to start their own film.
 *
 * Joining needs no account; hosting does. A guest arrives by invite link, types a
 * name on 11 and films, and everything they own hangs off an anonymous
 * `auth.users` row that lives in this device's AsyncStorage alone. That is a fine
 * identity to *appear* in someone else's memory with. It is a bad one to be the
 * host of a memory other people are joining, paying into and coming back to
 * months later — clear the app data and the event has no owner left.
 *
 * So the library's plus routes here instead of into onboarding whenever the
 * session is anonymous, and `create_event()` refuses an anonymous caller outright
 * (20260823180000_hosts_are_not_anonymous.sql). This screen is the way through,
 * not the wall — the wall is in the database.
 *
 * Like `(auth)/keep` it **links** rather than signs in: `linkIdentity()` attaches
 * the provider to the same user id, so the guest's memberships, clips and the
 * films they appear in all survive. Signing them in as a fresh user would strand
 * every one of them on an identity nobody can reach.
 *
 * Where it differs from `(auth)/keep`:
 *  - it has a back button, because it is `push`ed from a screen worth returning to
 *  - declining does **not** call `dismissPrompt()`. That flag means "stop offering
 *    to keep my films"; backing out of creating something is not that answer, and
 *    silencing the end-of-film offer because someone changed their mind about
 *    hosting would be reading far too much into a tap.
 *  - it `replace`s onward on success, so the gate is not behind them once passed
 *
 * **It looks exactly like 01 Landing** (2026-11-29, the user: coming from the
 * App Clip as a guest, "new moment" must show "the exact same login screen as
 * normal"): `LandingView`, with a close button. Only what Google and Apple do
 * differs — they link here, they sign in there. (Its own headline, "Start
 * your own memory", and "Not now" are gone with the old layout.)
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';

import { LandingView, type LandingPhase, type LandingProvider } from '@/components/ui/landing-view';
import { t } from '@/i18n';
import {
  getSession,
  isIdentityInUse,
  isSignInCancelled,
  linkIdentity,
  resolveDisplayName,
} from '@/lib/auth';
import { offerAccountSwitch } from '@/lib/account-switch';

export default function CreateAccountScreen() {
  const router = useRouter();
  const [phase, setPhase] = useState<LandingPhase>({ kind: 'idle' });

  async function handle(provider: LandingProvider) {
    if (phase.kind === 'signingIn') return;
    setPhase({ kind: 'signingIn', provider });

    try {
      await linkIdentity(provider);

      /*
        Defensive rather than expected. Every anonymous user reaching this screen
        should already have a name — a guest sets one on 11 before they can join,
        and the dev skip is sent to `(auth)/name` the moment it signs in — but the
        `add_host_as_member()` trigger reads `raw_user_meta_data ->> 'name'` at
        insert time and falls back to the literal 'Host'. A nameless host is worth
        one more screen, not a permanent wrong name on their own event.
      */
      const session = await getSession();
      if (session && !resolveDisplayName(session.user)) {
        router.replace('/(auth)/name');
        return;
      }

      router.replace('/(onboarding)/event');
    } catch (e) {
      // The provider already has an account: offer it instead (lib/account-switch.ts).
      if (isIdentityInUse(e)) {
        await switchAccount(e);
        return;
      }
      // Backing out of a native sheet is not a failure; an error banner left
      // behind by a dismissed sheet reads as broken. Same call `keep` makes.
      setPhase(
        isSignInCancelled(e) ? { kind: 'idle' } : { kind: 'error', message: t('errors.signInFailed') }
      );
    }
  }

  async function switchAccount(e: Parameters<typeof offerAccountSwitch>[0]) {
    try {
      const href = await offerAccountSwitch(e);
      if (href) {
        // They came here to host: an account with a name goes straight on.
        router.replace(href === '/(auth)/name' ? href : '/(onboarding)/event');
        return;
      }
      setPhase({ kind: 'idle' });
    } catch (switchError) {
      setPhase(
        isSignInCancelled(switchError)
          ? { kind: 'idle' }
          : { kind: 'error', message: t('errors.signInFailed') }
      );
    }
  }

  // Pushed from Moments, so closing is a real answer — it declines *hosting*,
  // nothing else (see the note at the top).
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(library)/films'));

  return (
    <LandingView phase={phase} onProvider={(provider) => void handle(provider)} onBack={close} />
  );
}
