/**
 * What 05.1 asks its code sheet for. The sheet is a route (`app/code-sheet`,
 * a native iOS sheet), and a route cannot be handed a callback, so the request
 * waits here between the push and the sheet's first render — as
 * `lib/time-request.ts` does for 04's time sheet.
 */

import type { CreatorCode } from './tiers';

export type CodeSheetRequest = {
  /** A code the server accepted. */
  onDone: (code: CreatorCode) => void;
};

let pending: CodeSheetRequest | null = null;

export function requestCode(request: CodeSheetRequest) {
  pending = request;
}

/** The request the sheet was opened for; null when it was opened without one. */
export function pendingCodeRequest(): CodeSheetRequest | null {
  return pending;
}
