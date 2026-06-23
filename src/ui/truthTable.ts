import { ruleToTable, tableToRule } from "../engine/elementary";
import type { Store } from "../state";
import { el } from "./dom";

/** Trio indices in display order: 111, 110, 101, 100, 011, 010, 001, 000. */
const TRIOS = [7, 6, 5, 4, 3, 2, 1, 0];

function box(on: number): HTMLElement {
  return el("span", { className: `box ${on ? "filled" : "open"}` });
}

export class TruthTable {
  private root: HTMLElement;
  private unsub: () => void;

  constructor(container: HTMLElement, private store: Store) {
    this.root = el("div", { className: "truth-table" });
    container.append(this.root);
    this.render();
    this.unsub = store.subscribe(() => this.render());
  }

  private render(): void {
    const table = ruleToTable(this.store.get().rule);
    this.root.replaceChildren();
    for (const trio of TRIOS) {
      const l = (trio >> 2) & 1;
      const c = (trio >> 1) & 1;
      const r = trio & 1;
      const parents = el("span", { className: "parents" }, [box(l), box(c), box(r)]);
      const result = el("span", {
        className: `result ${table[trio] ? "on" : "off"}`,
      }, [box(table[trio])]);
      const button = el("button", { className: "trio", type: "button" }, [parents, result]);
      button.addEventListener("click", () => this.toggle(trio));
      this.root.append(button);
    }
  }

  private toggle(trio: number): void {
    const table = ruleToTable(this.store.get().rule);
    table[trio] = table[trio] ? 0 : 1;
    this.store.set({ rule: tableToRule(table) });
  }

  destroy(): void {
    this.unsub();
    this.root.remove();
  }
}
