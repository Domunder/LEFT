/**
 * Marking one's own photos for a mission, before the film is developed —
 * the logic that lived in "Your shots" until that screen was merged into the
 * album (2026-11-29).
 *
 * The guest's missions as the server last gave them (or this phone's copy,
 * offline), with the tags still owed by the upload queue laid over them; and
 * the picker's state: which photo it is open for, whether a tag is being
 * sent, and what the server said if it refused. A frame still waiting for its
 * claim is tagged in the queue; a claimed one goes straight to the server
 * (`setShotMission`).
 *
 * `enabled` false (an album whose event is over, or no event yet) asks nothing.
 */

import { useCallback, useEffect, useMemo, useState } from "react";

import { t } from "@/i18n";
import { getSession } from "@/lib/auth";
import { getEvent, isDeveloped } from "@/lib/events";
import type { Mission } from "@/lib/missions";
import {
  applyMissionTag,
  cachedMissions,
  fetchMissions,
  withQueuedTags,
} from "@/lib/my-shots";
import { setShotMission, subscribeToQueue } from "@/lib/upload-queue";

/** What the server said, in words for the picker. */
function tagFailure(error: unknown): { message: string; closed: boolean } {
  const hint = (error as { hint?: string } | null)?.hint;
  if (hint === "event_closed") {
    return { message: t("camera.missionsLocked"), closed: true };
  }
  if (hint === "not_yours") {
    return { message: t("camera.missionNotYours"), closed: false };
  }
  return { message: t("camera.missionSaveFailed"), closed: false };
}

export function useShotMissions(eventId: string | undefined, enabled: boolean) {
  /** Bumped on every queue change: owed mission tags move with the frames. */
  const [queueVersion, setQueueVersion] = useState(0);
  /** Bumped when a tag reached the server or was dropped. */
  const [missionsVersion, setMissionsVersion] = useState(0);

  useEffect(() => {
    if (!eventId || !enabled) return;
    return subscribeToQueue((change) => {
      if (change.type === "changed") setQueueVersion((n) => n + 1);
      else if (change.type === "mission" && change.eventId === eventId) {
        const tag = change.tag;
        if (tag) {
          setServerMissions((current) =>
            applyMissionTag(current, tag.photoId, tag.missionId),
          );
        }
        setMissionsVersion((n) => n + 1);
      }
    });
  }, [eventId, enabled]);

  /** The server's last answer (or this phone's copy of it). */
  const [serverMissions, setServerMissions] = useState<Mission[]>([]);
  /** Whether photos can still be marked: missions dealt, film not developed. */
  const [canTag, setCanTag] = useState(false);

  useEffect(() => {
    if (!eventId || !enabled) {
      setCanTag(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      const userId = (await getSession().catch(() => null))?.user.id;
      if (!userId || cancelled) return;

      const cached = await cachedMissions(eventId, userId);
      if (cancelled) return;
      if (cached) {
        setServerMissions((current) => (current.length > 0 ? current : cached));
        // Offline the film's state is unknown; the server refuses a late tag.
        setCanTag(cached.length > 0);
      }

      try {
        const event = await getEvent(eventId);
        const live = event.status === "live" && !isDeveloped(event);
        if (event.missions_per_guest == null || !live) {
          if (!cancelled) {
            setCanTag(false);
            if (event.missions_per_guest == null) setServerMissions([]);
          }
          return;
        }
        const fresh = await fetchMissions(eventId, userId);
        if (cancelled) return;
        setServerMissions(fresh);
        setCanTag(fresh.length > 0);
      } catch {
        // Offline: the cached copy stands.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId, enabled, missionsVersion]);

  const missions = useMemo(
    () => (eventId ? withQueuedTags(eventId, serverMissions) : serverMissions),
    // `queueVersion` stands for the queue's contents, which live outside React.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [eventId, serverMissions, queueVersion],
  );

  const [picker, setPicker] = useState<{ photoId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openPicker = useCallback((photoId: string) => {
    setError(null);
    setPicker({ photoId });
  }, []);

  const closePicker = useCallback(() => {
    setPicker(null);
    setError(null);
  }, []);

  // Plain: the React Compiler memoizes it (a manual useCallback here is refused by the lint).
  const pick = async (photoId: string, missionId: string | null) => {
    if (!eventId || busy) return;
    setBusy(true);
    setError(null);
    try {
      const outcome = await setShotMission(eventId, photoId, missionId);
      // Sent: the server has it — show it now, the refetch confirms it.
      // Queued: the queue's owed tag already shows through `withQueuedTags`.
      if (outcome === "sent") {
        setServerMissions((current) =>
          applyMissionTag(current, photoId, missionId),
        );
      }
      setPicker(null);
    } catch (e) {
      const failure = tagFailure(e);
      setError(failure.message);
      if (failure.closed) setCanTag(false);
    } finally {
      setBusy(false);
    }
  };

  return {
    missions,
    /** The viewer may offer "Mission" on a photo. */
    taggable: enabled && canTag && missions.length > 0,
    picker,
    busy,
    error,
    openPicker,
    closePicker,
    pick,
  };
}
