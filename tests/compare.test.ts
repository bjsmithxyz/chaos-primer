import { describe, it, expect } from "vitest";
import { firstDivergence, convergenceRow } from "../src/engine/compare";
import type { Row } from "../src/engine/elementary";

const r = (s: string): Row =>
  Uint8Array.from([...s].map((c) => (c === "1" ? 1 : 0)));

describe("firstDivergence", () => {
  it("returns the first differing index", () => {
    expect(firstDivergence([r("10"), r("11"), r("00")], [r("10"), r("01"), r("00")])).toBe(1);
  });
  it("returns null when identical over common length", () => {
    expect(firstDivergence([r("10"), r("11")], [r("10"), r("11"), r("00")])).toBeNull();
  });
});

describe("convergenceRow", () => {
  it("returns the start of the matching suffix", () => {
    // differ at row 0, identical from row 1 onward
    expect(convergenceRow([r("10"), r("11"), r("00")], [r("01"), r("11"), r("00")])).toBe(1);
  });
  it("returns 0 when identical throughout", () => {
    expect(convergenceRow([r("11"), r("00")], [r("11"), r("00")])).toBe(0);
  });
  it("returns null when the latest rows differ", () => {
    expect(convergenceRow([r("11"), r("00")], [r("11"), r("01")])).toBeNull();
  });
});
