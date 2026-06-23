import { describe, it, expect } from "vitest";
import {
  ruleToTable,
  tableToRule,
  step,
  rowsEqual,
  isEmpty,
  type Row,
} from "../src/engine/elementary";

const r = (s: string): Row =>
  Uint8Array.from([...s].map((c) => (c === "1" ? 1 : 0)));

describe("ruleToTable / tableToRule", () => {
  it("decodes rule 22 to its 8-entry table", () => {
    // 22 = 0b00010110 -> bits for index 0..7
    expect([...ruleToTable(22)]).toEqual([0, 1, 1, 0, 1, 0, 0, 0]);
  });
  it("round-trips all 256 rules", () => {
    for (let n = 0; n < 256; n++) {
      expect(tableToRule(ruleToTable(n))).toBe(n);
    }
  });
  it("rejects out-of-range rules", () => {
    expect(() => ruleToTable(-1)).toThrow();
    expect(() => ruleToTable(256)).toThrow();
  });
});

describe("step (rule 22)", () => {
  const t22 = ruleToTable(22);
  it("grows a single centered cell (book edges)", () => {
    // 00100 -> trios: index2-> ... rule22 fills iff exactly one of trio set
    expect([...step(r("00100"), t22, "book")]).toEqual([0, 1, 1, 1, 0]);
  });
  it("reduces an all-ones row to all zeros (book edges)", () => {
    expect([...step(r("1111"), t22, "book")]).toEqual([0, 0, 0, 0]);
  });
  it("wrap edges use the opposite end as the neighbor", () => {
    // 1000 wrap: cell0 trio (left=row[3]=0,c=1,r=0)=index4->1; cell3 trio (0,0,left of wrap=row0=1)
    expect([...step(r("1000"), t22, "wrap")]).toEqual([1, 1, 0, 1]);
  });
});

describe("rowsEqual / isEmpty", () => {
  it("compares rows by content", () => {
    expect(rowsEqual(r("101"), r("101"))).toBe(true);
    expect(rowsEqual(r("101"), r("100"))).toBe(false);
    expect(rowsEqual(r("10"), r("100"))).toBe(false);
  });
  it("detects an empty row", () => {
    expect(isEmpty(r("000"))).toBe(true);
    expect(isEmpty(r("001"))).toBe(false);
  });
});
