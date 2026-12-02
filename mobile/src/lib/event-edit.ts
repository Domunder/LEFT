/**
 * Editing an existing event with the screens that created it (2026-11-28, the
 * user: the settings are "a list where you can go to a screen" and set each
 * thing again).
 *
 * The creation steps (03 look, 04 start and end, 04.2 reveal, 05.1 group and
 * roll) read and write the onboarding draft. To edit, the event's values are
 * put into that draft together with `edit`; a step that finds `draft.edit`
 * saves through the server's setters and goes back instead of going on. The
 * settings list clears the draft again whenever it comes back into view, so a
 * later new event does not start prefilled.
 */

import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { messageFor } from './auth-errors';
import { revealModeOf, type Event } from './events';
import { useOnboarding, type OnboardingDraft } from './onboarding-draft';

/** The draft a creation step shows for this event. */
export function draftFromEvent(
  event: Event,
  unlocked: { level: number; paid: boolean }
): OnboardingDraft {
  return {
    filmName: event.name,
    look: event.look,
    startsAt: event.starts_at ? new Date(event.starts_at) : undefined,
    endsAt: new Date(event.ends_at),
    reveal: { mode: revealModeOf(event), delayHours: event.reveal_delay_hours },
    maxMembers: event.max_members,
    rollSize: event.roll_size,
    edit: {
      eventId: event.id,
      status: event.status,
      endsAt: event.ends_at,
      unlocked,
    },
  };
}

/**
 * For a creation step: whether it is editing, and `save(run)`, which runs the
 * change, goes back to the list on success and says why in an alert when the
 * server refuses.
 */
export function useEventEdit() {
  const router = useRouter();
  const { draft } = useOnboarding();
  const [saving, setSaving] = useState(false);

  async function save(run: () => Promise<unknown>) {
    if (saving) return;
    setSaving(true);
    try {
      await run();
      router.back();
    } catch (e) {
      Alert.alert(messageFor(e));
      setSaving(false);
    }
  }

  return { edit: draft.edit ?? null, saving, save };
}
