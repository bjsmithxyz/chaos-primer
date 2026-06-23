import { GridRenderer } from "../render/gridRenderer";
import { ruleToTable, step, type Row, type EdgeMode } from "../engine/elementary";
import { convergenceRow } from "../engine/compare";
import { fromBits, randomRow } from "../presets";
import { el } from "../ui/dom";
import type { Store } from "../state";

const CELL_SIZE = 6;
const GENERATIONS = 120;

export function buildHistories(
  starts: Row[],
  rule: number,
  edge: EdgeMode,
  generations: number,
): Row[][] {
  const table = ruleToTable(rule);
  return starts.map((start) => {
    const history: Row[] = [start.slice()];
    for (let i = 0; i < generations; i++) {
      history.push(step(history[history.length - 1], table, edge));
    }
    return history;
  });
}

export class ConvergenceMode {
  private starts: Row[];
  private boards: GridRenderer[] = [];
  private info: HTMLElement;
  private unsub: () => void;

  constructor(private root: HTMLElement, private store: Store) {
    const width = 41;
    this.starts = [
      fromBits("00000000000000000001000000000000000000000"),
      fromBits("00000000000001000000000001000000000000000"),
      randomRow(width),
      randomRow(width),
    ];
    this.info = el("p", { className: "info" });
    const grid = el("div", { className: "convergence-grid" });
    const help = el("p", { className: "info", textContent:
      "Four different starting rows under the same rule. Watch whether any two settle into the same pattern — if they do, you can't tell which start you came from." });
    this.root.append(el("div", { className: "mode convergence" }, [help, grid, this.info]));

    for (let i = 0; i < this.starts.length; i++) {
      const canvas = el("canvas", { className: "grid-canvas" });
      grid.append(el("figure", {}, [
        el("figcaption", { textContent: `Start ${i + 1}` }), canvas,
      ]));
      this.boards.push(new GridRenderer(canvas, CELL_SIZE));
    }

    this.unsub = store.subscribe(() => this.render());
    this.render();
  }

  private render(): void {
    const s = this.store.get();
    const histories = buildHistories(this.starts, s.rule, s.edge, GENERATIONS);
    histories.forEach((h, i) => this.boards[i].draw(h));

    const matches: string[] = [];
    for (let i = 0; i < histories.length; i++) {
      for (let j = i + 1; j < histories.length; j++) {
        const at = convergenceRow(histories[i], histories[j]);
        if (at !== null) matches.push(`Starts ${i + 1} and ${j + 1} converge from row ${at}.`);
      }
    }
    this.info.textContent = matches.length
      ? matches.join(" ")
      : "No two of these starts have converged within the shown generations.";
  }

  destroy(): void {
    this.unsub();
    this.root.replaceChildren();
  }
}
