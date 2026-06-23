import { rowsEqual, type Row } from "./elementary";

/** First row index where a and b differ, or null if equal over common length. */
export function firstDivergence(a: Row[], b: Row[]): number | null {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (!rowsEqual(a[i], b[i])) return i;
  return null;
}

/** First row index from which a and b are identical for the rest of the common
 *  range (they have converged), or null if their latest common rows differ. */
export function convergenceRow(a: Row[], b: Row[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n === 0) return null;
  let i = n - 1;
  if (!rowsEqual(a[i], b[i])) return null;
  while (i > 0 && rowsEqual(a[i - 1], b[i - 1])) i--;
  return i;
}
