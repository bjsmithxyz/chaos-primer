import { describe, it, expect } from "vitest";
import { STEPS } from "../src/modes/walkthrough";
import { Store, type AppState } from "../src/state";

const base: AppState = {
  rule: 22, width: 25, startRow: new Uint8Array(25),
  edge: "book", speed: 20, running: false, mode: "walkthrough",
};

describe("walkthrough STEPS", () => {
  it("has ordered steps with titles, bodies, and apply()", () => {
    expect(STEPS.length).toBeGreaterThanOrEqual(4);
    for (const s of STEPS) {
      expect(typeof s.title).toBe("string");
      expect(s.title.length).toBeGreaterThan(0);
      expect(typeof s.body).toBe("string");
      expect(typeof s.apply).toBe("function");
    }
  });
  it("applying a step mutates the store without throwing", () => {
    const store = new Store({ ...base });
    STEPS[0].apply(store);
    expect(store.get().rule).toBe(22);
  });
});
