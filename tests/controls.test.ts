// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { Controls } from "../src/ui/controls";
import { Store, type AppState } from "../src/state";

const base: AppState = {
  rule: 22, width: 9, startRow: new Uint8Array(9),
  edge: "book", speed: 20, running: false, mode: "explore",
};

function setup() {
  const root = document.createElement("div");
  const store = new Store({ ...base });
  const actions = { step: vi.fn(), reset: vi.fn(), randomize: vi.fn() };
  new Controls(root, store, actions);
  return { root, store, actions };
}

describe("Controls", () => {
  it("writes a clamped rule to the store", () => {
    const { root, store } = setup();
    const input = root.querySelector<HTMLInputElement>('input[name="rule"]')!;
    input.value = "300";
    input.dispatchEvent(new Event("input"));
    expect(store.get().rule).toBe(255);
  });
  it("toggles running on play/pause", () => {
    const { root, store } = setup();
    root.querySelector<HTMLButtonElement>('button[name="play"]')!.click();
    expect(store.get().running).toBe(true);
  });
  it("invokes actions for step/reset/randomize", () => {
    const { root, actions } = setup();
    root.querySelector<HTMLButtonElement>('button[name="step"]')!.click();
    root.querySelector<HTMLButtonElement>('button[name="reset"]')!.click();
    root.querySelector<HTMLButtonElement>('button[name="randomize"]')!.click();
    expect(actions.step).toHaveBeenCalledOnce();
    expect(actions.reset).toHaveBeenCalledOnce();
    expect(actions.randomize).toHaveBeenCalledOnce();
  });
  it("syncs the rule input when the store changes", () => {
    const { root, store } = setup();
    store.set({ rule: 90 });
    const input = root.querySelector<HTMLInputElement>('input[name="rule"]')!;
    expect(input.value).toBe("90");
  });
});
