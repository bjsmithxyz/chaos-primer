import { describe, it, expect, vi } from "vitest";
import { Store, type AppState } from "../src/state";

const base: AppState = {
  rule: 22,
  width: 9,
  startRow: new Uint8Array(9),
  edge: "book",
  speed: 20,
  running: false,
  mode: "explore",
};

describe("Store", () => {
  it("returns current state", () => {
    expect(new Store(base).get().rule).toBe(22);
  });
  it("merges patches and notifies subscribers", () => {
    const store = new Store(base);
    const seen = vi.fn();
    store.subscribe(seen);
    store.subscribe((s, prev) => { void s; expect(prev.rule).toBe(22); });
    store.set({ rule: 90 });
    expect(store.get().rule).toBe(90);
    expect(store.get().width).toBe(9);
    expect(seen).toHaveBeenCalledTimes(1);
  });
  it("stops notifying after unsubscribe", () => {
    const store = new Store(base);
    const seen = vi.fn();
    const off = store.subscribe(seen);
    off();
    store.set({ rule: 1 });
    expect(seen).not.toHaveBeenCalled();
  });
});
