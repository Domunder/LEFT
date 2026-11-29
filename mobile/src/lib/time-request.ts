/**
 * What 04 asks its time sheet for. The sheet is a route (`app/time-sheet`,
 * a native iOS sheet), and a route cannot be handed a callback or a Date, so
 * the request waits here between the push and the sheet's first render.
 */

export type TimeSheetRequest = {
  /** "Starts" / "Ends". */
  label: string;
  /** The moment as it stands; its day is kept, its clock seeds the wheels. */
  moment: Date;
  /** The earliest moment that may be chosen… */
  notBefore: Date;
  /** …and whether that moment itself is allowed (the start may be "now"). */
  inclusive: boolean;
  /** What to say while the staged time is too early. */
  tooEarly: string;
  /** Done was tapped with an allowed time. */
  onDone: (moment: Date) => void;
  /** The sheet went away, however it did. */
  onClose: () => void;
};

let pending: TimeSheetRequest | null = null;

export function requestTime(request: TimeSheetRequest) {
  pending = request;
}

/** The request the sheet was opened for; null when it was opened without one. */
export function pendingTimeRequest(): TimeSheetRequest | null {
  return pending;
}
