import { describe, it, expect } from "vitest";
import { buildHistories } from "../src/modes/convergence";
import { fromBits } from "../src/presets";

describe("buildHistories", () => {
  it("produces one history per start, each generations+1 long", () => {
    const out = buildHistories([fromBits("00100"), fromBits("01010")], 22, "book", 3);
    expect(out.length).toBe(2);
    expect(out[0].length).toBe(4);
    expect(out[1].length).toBe(4);
    expect([...out[0][0]]).toEqual([0, 0, 1, 0, 0]);
  });
});
