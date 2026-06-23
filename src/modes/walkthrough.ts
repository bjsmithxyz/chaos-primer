import { ExploreMode } from "./explore";
import { singleCenter, mutationBase, mutationVariant, randomRow } from "../presets";
import { el } from "../ui/dom";
import type { Store } from "../state";

export interface WalkStep {
  title: string;
  body: string;
  apply(store: Store): void;
}

export const STEPS: WalkStep[] = [
  {
    title: "Rule 22, one seed",
    body: "Start with a single filled cell and apply rule 22: fill a cell when exactly one of the three cells above it is filled. Press Play.",
    apply: (store) => store.set({ rule: 22, width: 121, startRow: singleCenter(121), running: false }),
  },
  {
    title: "Order from one cell",
    body: "From that single seed, rule 22 draws a self-similar Sierpinski-like triangle — structure with no randomness in sight.",
    apply: (store) => store.set({ rule: 22, width: 121, startRow: singleCenter(121), running: true }),
  },
  {
    title: "A wide random start",
    body: "Seed the row at random and the same rule churns out an unpredictable, cloud-like pattern. You can't shortcut it — you must simulate every row.",
    apply: (store) => store.set({ rule: 22, width: 201, startRow: randomRow(201), running: true }),
  },
  {
    title: "Extinction",
    body: "Some starting states are non-viable. This all-open row stays empty forever under rule 22.",
    apply: (store) => store.set({ rule: 22, width: 25, startRow: mutationBase(), running: true }),
  },
  {
    title: "A butterfly in box 20",
    body: "Flip a single cell — box 20 — and life erupts. One bit of difference in the start changes everything: sensitive dependence on initial conditions.",
    apply: (store) => store.set({ rule: 22, width: 25, startRow: mutationVariant(), running: true }),
  },
];

export class WalkthroughMode {
  private explore: ExploreMode;
  private index = 0;
  private title: HTMLElement;
  private body: HTMLElement;
  private counter: HTMLElement;

  constructor(private root: HTMLElement, private store: Store) {
    this.title = el("h2", { className: "walk-title" });
    this.body = el("p", { className: "walk-body" });
    this.counter = el("span", { className: "walk-counter" });
    const prev = el("button", { type: "button", textContent: "← Prev" });
    const next = el("button", { type: "button", textContent: "Next →" });
    prev.addEventListener("click", () => this.go(this.index - 1));
    next.addEventListener("click", () => this.go(this.index + 1));

    const panel = el("div", { className: "walk-panel" }, [
      this.title, this.body,
      el("div", { className: "walk-nav" }, [prev, this.counter, next]),
    ]);
    const host = el("div", { className: "walk-host" });
    this.root.append(el("div", { className: "mode walkthrough" }, [panel, host]));

    this.explore = new ExploreMode(host, store);
    this.go(0);
  }

  private go(i: number): void {
    this.index = Math.max(0, Math.min(STEPS.length - 1, i));
    const step = STEPS[this.index];
    this.title.textContent = step.title;
    this.body.textContent = step.body;
    this.counter.textContent = `${this.index + 1} / ${STEPS.length}`;
    step.apply(this.store);
  }

  destroy(): void {
    this.explore.destroy();
    this.root.replaceChildren();
  }
}
