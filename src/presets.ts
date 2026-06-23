import type { Row } from "./engine/elementary";

export function empty(width: number): Row {
  return new Uint8Array(width);
}

export function singleCenter(width: number): Row {
  const row = new Uint8Array(width);
  row[Math.floor(width / 2)] = 1;
  return row;
}

export function fromBits(bits: string): Row {
  const row = new Uint8Array(bits.length);
  for (let i = 0; i < bits.length; i++) row[i] = bits[i] === "1" ? 1 : 0;
  return row;
}

export function randomRow(width: number, rng: () => number = Math.random): Row {
  const row = new Uint8Array(width);
  for (let i = 0; i < width; i++) row[i] = rng() < 0.5 ? 1 : 0;
  return row;
}

// "Box 20" mutation beat from the note ---------------------------------------
export const MUTATION_WIDTH = 25;
export const MUTATION_BOX = 20; // 1-based, as in the note
export const MUTATION_INDEX = MUTATION_BOX - 1;

/** Nonviable starting state: all open -> stays extinct under rule 22. */
export function mutationBase(): Row {
  return empty(MUTATION_WIDTH);
}

/** Same row with box 20 filled: one live cell that rule 22 grows indefinitely. */
export function mutationVariant(): Row {
  const row = mutationBase();
  row[MUTATION_INDEX] = 1;
  return row;
}
