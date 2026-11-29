/**
 * 01 · Landing
 *
 * App entry / marketing splash, and now the app's **only** way in.
 *
 * **Since 1.3.0 there is no photo slideshow here** (the user): on the dark
 * page with the ambient glow, part of an iPhone rises from below — LEFT's
 * camera over a winter landscape — and runs on behind the copy, with a
 * viewfinder's marks in grey around it (`LandingPhone`). It does nothing
 * else. The auth screens keep the slideshow. No start-up logo animation.
 *
 * The logo header on top, and at
 * the bottom the three things a new user can do: sign in with Google, sign in
 * with Apple, or join somebody else's group.
 *
 * The copy and buttons stand directly on the photos (2026-11-16, the user's
 * call): the framed glass panel that used to carry them covered the lower half
 * of every picture, and with it most of the people in them. The gradient alone
 * keeps the text readable now.
 *
 * Identity comes first here rather than at the end of onboarding. A host used to
 * walk 02→05.1 before the app knew who they were, which meant screen 06 owned the
 * sign-in, the purchase and the create all at once, and Landing's own header
 * button was a second, hidden way in. Both are gone: the providers sit on the
 * panel, and where a signed-in user goes next is `destinationAfterSignIn()`.
 *
 * Copy follows design/LEFT App.dc.html ("Join a Group"), which supersedes the
 * older labels in design/README.md. The artboard's "Start a Memory" CTA is
 * replaced by the provider row — there is nothing to start until we know who is
 * starting it.
 */

import type { Session } from '@supabase/supabase-js';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { LandingView, type LandingPhase, type LandingProvider } from '@/components/ui/landing-view';
import {
  isSignInCancelled,
  signInAnonymously,
  signInWithApple,
  signInWithGoogle,
} from '@/lib/auth';
import { messageFor } from '@/lib/auth-errors';
import { hrefAfterSignIn } from '@/lib/entry';

/** The drawing is `LandingView`, shared with the guest's gate to hosting. */
export default function LandingScreen() {
  const router = useRouter();
  const [phase, setPhase] = useState<LandingPhase>({ kind: 'idle' });

  /** Everything after a session exists — `hrefAfterSignIn()` in lib/entry.ts. */
  async function routeOnward(session: Session) {
    router.replace(await hrefAfterSignIn(session));
  }

  async function handleProvider(provider: LandingProvider) {
    setPhase({ kind: 'signingIn', provider });
    try {
      const session = provider === 'google' ? await signInWithGoogle() : await signInWithApple();
      await routeOnward(session);
    } catch (e) {
      // A dismissed native sheet should leave nothing behind.
      if (isSignInCancelled(e)) {
        setPhase({ kind: 'idle' });
        return;
      }
      setPhase({ kind: 'error', message: messageFor(e) });
    }
  }

  /**
   * The dev-only way in, for Expo Go.
   *
   * Neither provider's native module exists there, so without this the whole app
   * past this screen is unreachable — and navigating past the gate is not enough
   * on its own: `events.host_id` is `auth.uid()`, so with no session
   * `createEvent()` throws and `listMyEventSummaries()` comes back empty.
   *
   * So it signs in for real, anonymously, and then takes the same route a
   * provider does. Anonymous is the honest identity for it rather than a fake
   * account: it is a real `auth.users` row that every RLS policy already accepts
   * — it is exactly how guests work — and it has no name, so it lands on the
   * name screen just as a fresh Apple account would.
   *
   * Being exactly how guests work is also its limit now. Hosting requires a full
   * account — `create_event()` refuses an anonymous caller — so this lands in the
   * library rather than onboarding, and its plus offers `(auth)/create`, which
   * needs a provider Expo Go does not have. It exercises the guest half of the
   * app; the host flow needs a development build.
   */
  async function handleDevSkip() {
    setPhase({ kind: 'signingIn', provider: 'google' });
    try {
      await routeOnward(await signInAnonymously());
    } catch (e) {
      if (isSignInCancelled(e)) {
        setPhase({ kind: 'idle' });
        return;
      }
      setPhase({ kind: 'error', message: messageFor(e) });
    }
  }

  return (
    <LandingView
      phase={phase}
      onProvider={(provider) => void handleProvider(provider)}
      onDevSkip={() => void handleDevSkip()}
    />
  );
}
