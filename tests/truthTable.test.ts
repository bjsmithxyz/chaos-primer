// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { TruthTable } from "../src/ui/truthTable";
import { Store, type AppState } from "../src/state";

const base: AppState = {
  rule: 22, width: 9, startRow: new Uint8Array(9),
  edge: "book", speed: 20, running: false, mode: "explore",
};

describe("TruthTable", () => {
  it("renders eight trio buttons", () => {
    const root = document.createElement("div");
    new TruthTable(root, new Store(base));
    expect(root.querySelectorAll("button.trio").length).toBe(8);
  });
  it("clicking a trio flips that output bit in the rule", () => {
    const root = document.createElement("div");
    const store = new Store({ ...base, rule: 0 });
    new TruthTable(root, store);
    // buttons render index 7..0; last button is trio index 0 (bit 0)
    const buttons = root.querySelectorAll<HTMLButtonElement>("button.trio");
    buttons[buttons.length - 1].click();
    expect(store.get().rule).toBe(1);
  });
  it("re-renders when the rule changes in the store", () => {
    const root = document.createElement("div");
    const store = new Store({ ...base, rule: 0 });
    new TruthTable(root, store);
    store.set({ rule: 255 });
    expect(root.querySelectorAll("button.trio .result.on").length).toBe(8);
  });
});
