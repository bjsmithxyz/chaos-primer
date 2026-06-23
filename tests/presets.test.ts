import { describe, it, expect } from "vitest";
import {
  empty, singleCenter, fromBits, randomRow,
  mutationBase, mutationVariant, MUTATION_INDEX, MUTATION_WIDTH,
} from "../src/presets";
import { ruleToTable, step, isEmpty, type Row } from "../src/engine/elementary";

function runRule22(start: Row, generations: number): Row {
  const t = ruleToTable(22);
  let row = start;
  for (let i = 0; i < generations; i++) row = step(row, t, "book");
  return row;
}

describe("basic presets", () => {
  it("singleCenter sets exactly the middle cell", () => {
    const row = singleCenter(7);
    expect([...row]).toEqual([0, 0, 0, 1, 0, 0, 0]);
  });
  it("fromBits parses a bit string", () => {
    expect([...fromBits("1001")]).toEqual([1, 0, 0, 1]);
  });
  it("randomRow is deterministic under an injected rng", () => {
    const rng = () => 0.9; // always >= 0.5 -> 0
    expect([...randomRow(4, rng)]).toEqual([0, 0, 0, 0]);
  });
});

describe("mutation pair (sensitive dependence)", () => {
  it("variant differs from base by exactly one cell, at box 20", () => {
    const a = mutationBase();
    const b = mutationVariant();
    expect(a.length).toBe(MUTATION_WIDTH);
    let diffs = 0;
    let diffIndex = -1;
    for (let i = 0; i < MUTATION_WIDTH; i++) if (a[i] !== b[i]) { diffs++; diffIndex = i; }
    expect(diffs).toBe(1);
    expect(diffIndex).toBe(MUTATION_INDEX);
  });
  it("base stays extinct but the variant survives under rule 22", () => {
    expect(isEmpty(runRule22(mutationBase(), 10))).toBe(true);
    expect(isEmpty(runRule22(mutationVariant(), 10))).toBe(false);
  });
});
