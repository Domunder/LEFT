/**
 * "Turn on notifications" — the screen in front of the system's dialog
 * (1.3.0, 2026-11-29, the user). Root route `notify`.
 *
 * Shown once per install, at the moment someone first has a reason to be told
 * later (`claimPushExplainer()` in `lib/push.ts`): the host right after
 * creating an event, a guest waiting on 12. It says what LEFT sends — for a
 * host the joins and the reveal, for a guest the last hour and the reveal —
 * and shows those messages on a Lock Screen.
 *
 * "Turn on" raises the system dialog and registers the phone; "Not now"
 * leaves the dialog unused, so the ordinary prompt can still come at a later
 * moment (after a first shot, in another session).
 */

import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import {
  LockScreenMock,
  NotificationBanners,
  type MockNotification,
} from '@/components/ui/lock-screen-mock';
import { PermissionPrimer } from '@/components/ui/permission-primer';
import { t } from '@/i18n';
import { syncPush } from '@/lib/push';

export default function NotifyScreen() {
  const router = useRouter();
  const { role, eventName } = useLocalSearchParams<{ role?: string; eventName?: string }>();
  const [busy, setBusy] = useState(false);

  const host = role === 'host';
  const event = eventName || t('auth.pushMockEvent');

  // What the server sends, in its order: the earlier message first.
  const developed: MockNotification = {
    title: event,
    body: t('auth.pushMockDeveloped'),
    when: t('auth.pushMockNow'),
  };
  const notifications: MockNotification[] = host
    ? [
        {
          title: 'LEFT',
          body: t('auth.pushMockJoined', { name: t('auth.pushMockGuest'), event }),
          when: t('auth.pushMockEarlier'),
        },
        developed,
      ]
    : [{ title: event, body: t('auth.pushMockEnding'), when: t('auth.pushMockEarlier') }, developed];

  async function allow() {
    if (busy) return;
    setBusy(true);
    // Never throws; whatever the answer, this screen has done its part.
    await syncPush({ ask: true });
    router.back();
  }

  return (
    <PermissionPrimer
      headline={t('auth.pushPrimerHeadline')}
      body={host ? t('auth.pushPrimerBodyHost') : t('auth.pushPrimerBodyGuest')}
      allowLabel={t('auth.pushPrimerAllow')}
      allowIcon="bell"
      busy={busy}
      onAllow={() => void allow()}
      laterLabel={t('auth.pushPrimerLater')}
      onLater={() => router.back()}
      // Out of the display: larger than the phone (the user, 2026-11-29).
      overlay={<NotificationBanners notifications={notifications} />}>
      <LockScreenMock />
    </PermissionPrimer>
  );
}
