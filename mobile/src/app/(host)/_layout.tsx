import { Stack, useGlobalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { AmbientGlow } from '@/components/ui/ambient-glow';
import { Colors } from '@/constants/theme';
import { getSession } from '@/lib/auth';
import { getEvent } from '@/lib/events';
import { destinationFor } from '@/lib/film-status';

/**
 * Host-side group setup (screens 09, 10, and Missions). The Stack picks the
 * routes up from the folder; none is listed here.
 *
 * The glow is mounted here rather than in the screen, the same three-part setup
 * onboarding uses: painted once on this root, a transparent Stack content style so
 * the screens do not cover it, and `<Screen transparent>` inside each. Break any
 * one of the three and it disappears.
 *
 * Unlike onboarding's, it does not travel — 09 and 10 are two destinations, not a
 * swept flow — so the preset is fixed rather than read from a provider.
 *
 * **Only the host gets in** (2026-11-29, the user): every screen here — 10,
 * Event settings, the invitation image, Missions — changes the event. The
 * server already refuses a guest (RLS on `events`, the `set_event_*` doors,
 * the cover's storage policies); this keeps a guest who arrives by a stale
 * link from seeing the screens at all, and sends them where the moment is.
 */
export default function HostLayout() {
  useHostOnly();

  return (
    <View style={styles.root}>
      <AmbientGlow preset="invite" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: 'transparent' },
        }}
      />
    </View>
  );
}

/** A guest on a host screen is replaced onto the moment's own destination. */
function useHostOnly() {
  const router = useRouter();
  const { eventId } = useGlobalSearchParams<{ eventId?: string }>();

  useEffect(() => {
    if (!eventId) return;
    let alive = true;
    void Promise.all([getEvent(eventId), getSession()])
      .then(([event, session]) => {
        const userId = session?.user.id;
        if (!alive || !userId || event.host_id === userId) return;
        router.replace(destinationFor(event, userId));
      })
      // Unreadable (offline, gone): the screen shows its own state.
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [eventId, router]);
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
});
