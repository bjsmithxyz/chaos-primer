export type Cell = 0 | 1;
export type Row = Uint8Array;
export type EdgeMode = "book" | "wrap";

/** Build the 8-entry output lookup for an elementary rule (0-255).
 *  Index is the 3-bit trio value: (left<<2)|(center<<1)|right, range 0..7. */
export function ruleToTable(rule: number): Uint8Array {
  if (!Number.isInteger(rule) || rule < 0 || rule > 255) {
    throw new RangeError(`rule must be an integer 0-255, got ${rule}`);
  }
  const table = new Uint8Array(8);
  for (let i = 0; i < 8; i++) table[i] = (rule >> i) & 1;
  return table;
}

/** Inverse of ruleToTable. */
export function tableToRule(table: Uint8Array): number {
  let rule = 0;
  for (let i = 0; i < 8; i++) if (table[i]) rule |= 1 << i;
  return rule;
}

/** One generation.
 *  - "wrap": toroidal; the missing neighbor is the cell at the other end.
 *  - "book": the note's rule; the missing neighbor is treated as absent (0). */
export function step(row: Row, table: Uint8Array, edge: EdgeMode): Row {
  const n = row.length;
  const next = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let left: number;
    let right: number;
    if (edge === "wrap") {
      left = row[(i - 1 + n) % n];
      right = row[(i + 1) % n];
    } else {
      left = i === 0 ? 0 : row[i - 1];
      right = i === n - 1 ? 0 : row[i + 1];
    }
    const trio = (left << 2) | (row[i] << 1) | right;
    next[i] = table[trio];
  }
  return next;
}

export function rowsEqual(a: Row, b: Row): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function isEmpty(row: Row): boolean {
  for (let i = 0; i < row.length; i++) if (row[i]) return false;
  return true;
}
