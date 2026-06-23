import { GridRenderer, cellAt, type Overlays } from "../render/gridRenderer";
import { ruleToTable, step, type Row, type EdgeMode } from "../engine/elementary";
import { firstDivergence } from "../engine/compare";
import { mutationBase, MUTATION_INDEX } from "../presets";
import { el } from "../ui/dom";
import type { Store } from "../state";

const CELL_SIZE = 7;

function buildHistory(start: Row, rule: number, edge: EdgeMode, generations: number): Row[] {
  const table = ruleToTable(rule);
  const history: Row[] = [start.slice()];
  for (let i = 0; i < generations; i++) {
    history.push(step(history[history.length - 1], table, edge));
  }
  return history;
}

/** Build paired histories: `start`, and `start` with cell `flippedIndex` toggled. */
export function runBoth(
  start: Row,
  rule: number,
  edge: EdgeMode,
  generations: number,
  flippedIndex: number,
): { a: Row[]; b: Row[]; flippedIndex: number } {
  const variant = start.slice();
  variant[flippedIndex] = variant[flippedIndex] ? 0 : 1;
  return {
    a: buildHistory(start, rule, edge, generations),
    b: buildHistory(variant, rule, edge, generations),
    flippedIndex,
  };
}

export class SensitivityMode {
  private canvasA: HTMLCanvasElement;
  private canvasB: HTMLCanvasElement;
  private rendererA: GridRenderer;
  private rendererB: GridRenderer;
  private info: HTMLElement;
  private start: Row;
  private flipped = MUTATION_INDEX;
  private generations = 120;
  private unsub: () => void;

  constructor(private root: HTMLElement, private store: Store) {
    this.start = mutationBase();
    this.canvasA = el("canvas", { className: "grid-canvas" });
    this.canvasB = el("canvas", { className: "grid-canvas" });
    this.info = el("p", { className: "info" });

    const boards = el("div", { className: "boards" }, [
      el("figure", {}, [el("figcaption", { textContent: "Original" }), this.canvasA]),
      el("figure", {}, [el("figcaption", { textContent: "One cell flipped" }), this.canvasB]),
    ]);
    const help = el("p", { className: "info", textContent:
      "Click a cell in the top row of the right board to flip it, then watch where the two diverge." });
    this.root.append(el("div", { className: "mode sensitivity" }, [help, boards, this.info]));

    this.rendererA = new GridRenderer(this.canvasA, CELL_SIZE);
    this.rendererB = new GridRenderer(this.canvasB, CELL_SIZE);

    this.canvasB.addEventListener("click", (e) => this.onClick(e));
    this.unsub = store.subscribe(() => this.render());
    this.render();
  }

  private onClick(e: MouseEvent): void {
    const rect = this.canvasB.getBoundingClientRect();
    const hit = cellAt(e.clientX - rect.left, e.clientY - rect.top, CELL_SIZE, this.start.length, 1);
    if (hit && hit.row === 0) {
      this.flipped = hit.col;
      this.render();
    }
  }

  private render(): void {
    const s = this.store.get();
    const { a, b, flippedIndex } = runBoth(this.start, s.rule, s.edge, this.generations, this.flipped);
    const divergence = firstDivergence(a, b);

    const diff: Array<[number, number]> = [];
    for (let r = 0; r < b.length; r++) {
      for (let c = 0; c < b[r].length; c++) {
        if (a[r][c] !== b[r][c]) diff.push([r, c]);
      }
    }
    const overlayB: Overlays = { diff };

    this.rendererA.draw(a);
    this.rendererB.draw(b, overlayB);
    this.info.textContent = divergence === null
      ? `Flipped box ${flippedIndex + 1}: the two runs stay identical over ${this.generations} generations.`
      : `Flipped box ${flippedIndex + 1}: the two runs first diverge at row ${divergence}.`;
  }

  destroy(): void {
    this.unsub();
    this.root.replaceChildren();
  }
}
