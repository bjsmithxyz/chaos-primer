import { isEmpty, rowsEqual, type Row } from "./elementary";

export type Outcome =
  | { kind: "extinct" }
  | { kind: "periodic"; period: number }
  | { kind: "chaotic" };

/** Classify a generated history (index 0 = initial state).
 *  - extinct: the latest row is all zeros.
 *  - periodic: the latest row repeats an earlier row; period = the gap.
 *  - chaotic: neither, within the supplied history. */
export function classify(history: Row[]): Outcome {
  if (history.length === 0) return { kind: "chaotic" };
  const last = history[history.length - 1];
  if (isEmpty(last)) return { kind: "extinct" };
  for (let i = history.length - 2; i >= 0; i--) {
    if (rowsEqual(history[i], last)) {
      return { kind: "periodic", period: history.length - 1 - i };
    }
  }
  return { kind: "chaotic" };
}
