/**
 * "This Apple ID already has a LEFT account — sign in to it?"
 *
 * A guest who links a provider that already belongs to an account cannot have
 * both: Supabase keeps one identity per provider account. The case is real —
 * someone signed in on the app, later joined through the App Clip, and the app
 * adopted the clip's anonymous session (`lib/clip-handoff.ts`). Without this the
 * three link screens said "already in use" and left them locked out of their
 * own account until they found Log out in Settings.
 *
 * The guest's moments stay with the guest: rows, rolls and files hang off its
 * user id, and moving them is a server change not built yet. The prompt says so.
 */

import type { Href } from 'expo-router';
import { Alert } from 'react-native';

import { t } from '@/i18n';

import { type IdentityInUseError, signInToExistingAccount } from './auth';
import { hrefAfterSignIn } from './entry';

/** Ask, then switch. Resolves the route to `replace` with, or null when declined. */
export async function offerAccountSwitch(e: IdentityInUseError): Promise<Href | null> {
  const provider = e.provider === 'apple' ? 'Apple' : 'Google';

  const confirmed = await new Promise<boolean>((resolve) => {
    Alert.alert(
      t('auth.switchTitle', { provider }),
      t('auth.switchBody', { provider }),
      [
        { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('auth.switchConfirm'), onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
  if (!confirmed) return null;

  const session = await signInToExistingAccount(e);
  return hrefAfterSignIn(session);
}
