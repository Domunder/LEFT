/**
 * The roll — how many shots each guest gets — and the group sizes 05.1 offers.
 *
 * **A display mirror with no authority.** `create_event()` validates the roll and
 * the group, `claim_shot()` counts the frames, `join_event()` holds the cap. If
 * this file drifts, a screen offers something the server refuses; nothing is
 * oversold.
 */

import { t } from '@/i18n';

/** `null` is the unlimited roll, as it is in `events.roll_size`. */
export type RollSize = number | null;

/** Film-roll sizes, smallest first, then unlimited. Mirrors the column's check. */
export const ROLL_SIZES: readonly RollSize[] = [5, 10, 16, 24, 36, null] as const;

/** What 05.1 preselects: the classic roll. */
export const DEFAULT_ROLL_SIZE = 24;

/**
 * "Unlimited guests" as a number: `max_event_members()`, a fair-use ceiling
 * like the unlimited roll's. Drawn as "∞", never as 500.
 */
export const UNLIMITED_GROUP = 500;

/**
 * 05.1's group presets. Seven, which is what the bar has room for; the last
 * is "unlimited guests" (2026-12-01 — it took the place of 5, which cost the
 * same as 10 and 25: nothing). `max_members` is a hard cap on joins.
 */
export const GROUP_PRESETS = [10, 25, 50, 100, 150, 200, UNLIMITED_GROUP] as const;

export const DEFAULT_GROUP_SIZE = 25;

/** Whether a group size is the "unlimited guests" plan. */
export function isUnlimitedGroup(maxMembers: number): boolean {
  return maxMembers >= UNLIMITED_GROUP;
}

/** The numeral on a group segment: "100", or "∞". */
export function groupNumeral(maxMembers: number): string {
  return isUnlimitedGroup(maxMembers) ? '∞' : String(maxMembers);
}

/** "Up to 100 people", or "Unlimited guests". */
export function groupWords(maxMembers: number): string {
  return isUnlimitedGroup(maxMembers)
    ? t('onboarding.groupUnlimited')
    : t('onboarding.groupUpTo', { count: maxMembers });
}

/** The preset a group size is shown as: itself, or the next one up. */
export function groupPresetFor(maxMembers: number): number {
  return GROUP_PRESETS.find((preset) => preset >= maxMembers) ?? UNLIMITED_GROUP;
}

export function isUnlimited(roll: RollSize): roll is null {
  return roll === null;
}

/** The numeral on a roll card: "24", or "∞". */
export function rollNumeral(roll: RollSize): string {
  return roll === null ? '∞' : String(roll);
}

/** Spoken form, for accessibility labels: "24 shots each". */
export function rollWords(roll: RollSize): string {
  return roll === null ? t('onboarding.rollUnlimitedEach') : t('onboarding.rollEach', { count: roll });
}

/**
 * The camera's counter. `shotsLeft` is what `claim_shot()` returned — null on an
 * unlimited roll, where there is nothing to count down.
 */
export function shotsLeftLabel(shotsLeft: number | null): string {
  if (shotsLeft === null) return '∞';
  return t('onboarding.shotsLeft', { count: shotsLeft });
}
