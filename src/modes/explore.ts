import { GridRenderer, cellAt, type Overlays } from "../render/gridRenderer";
import { ruleToTable, step, type Row } from "../engine/elementary";
import { classify } from "../engine/classify";
import { Controls } from "../ui/controls";
import { TruthTable } from "../ui/truthTable";
import { randomRow } from "../presets";
import { el } from "../ui/dom";
import type { Store } from "../state";

const CELL_SIZE = 7;
const MAX_ROWS = 400;

export class ExploreMode {
  private history: Row[] = [];
  private renderer: GridRenderer;
  private canvas: HTMLCanvasElement;
  private badge: HTMLElement;
  private controls: Controls;
  private truthTable: TruthTable;
  private overlay: Overlays = {};
  private raf = 0;
  private lastTick = 0;
  private unsub: () => void;
  private boundLoop = (t: number) => this.loop(t);

  constructor(private root: HTMLElement, private store: Store) {
    this.canvas = el("canvas", { className: "grid-canvas" });
    this.badge = el("span", { className: "badge" });

    const sidebar = el("div", { className: "sidebar" });
    const content = el("div", { className: "sidebar-content" });
    const toggle = el("button", {
      className: "sidebar-toggle",
      type: "button",
      title: "Hide controls",
      textContent: "✕",
    });
    toggle.setAttribute("aria-expanded", "true");
    toggle.addEventListener("click", () => {
      const collapsed = sidebar.classList.toggle("collapsed");
      toggle.textContent = collapsed ? "⚙" : "✕";
      toggle.title = collapsed ? "Show controls" : "Hide controls";
      toggle.setAttribute("aria-expanded", String(!collapsed));
    });
    this.truthTable = new TruthTable(content, store);
    this.controls = new Controls(content, store, {
      step: () => this.stepOnce(),
      reset: () => this.reset(),
      randomize: () => store.set({ startRow: randomRow(store.get().width) }),
    });
    content.append(el("div", { className: "badge-row" }, [
      el("span", { textContent: "Outcome: " }), this.badge,
    ]));
    sidebar.append(toggle, content);

    const stage = el("div", { className: "stage" }, [this.canvas]);
    this.root.append(el("div", { className: "mode explore" }, [stage, sidebar]));

    this.renderer = new GridRenderer(this.canvas, CELL_SIZE);

    this.canvas.addEventListener("mousemove", (e) => this.onHover(e));
    this.canvas.addEventListener("mouseleave", () => {
      this.overlay = {};
      this.draw();
    });

    this.unsub = store.subscribe((s, prev) => this.onState(s, prev));
    this.reset();
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  private reset(): void {
    this.history = [this.store.get().startRow.slice()];
    this.refresh();
  }

  private stepOnce(): void {
    const s = this.store.get();
    const table = ruleToTable(s.rule);
    const last = this.history[this.history.length - 1];
    this.history.push(step(last, table, s.edge));
    if (this.history.length > MAX_ROWS) this.history.shift();
    this.refresh();
  }

  private onState(s: ReturnType<Store["get"]>, prev: ReturnType<Store["get"]>): void {
    if (
      s.rule !== prev.rule ||
      s.width !== prev.width ||
      s.edge !== prev.edge ||
      s.startRow !== prev.startRow
    ) {
      this.reset();
    }
  }

  private loop(t: number): void {
    const s = this.store.get();
    if (s.running) {
      const interval = 1000 / s.speed;
      if (t - this.lastTick >= interval) {
        this.lastTick = t;
        if (this.history.length < MAX_ROWS) this.stepOnce();
        else this.store.set({ running: false });
      }
    }
    this.raf = requestAnimationFrame(this.boundLoop);
  }

  private onHover(e: MouseEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    const cols = this.history[0]?.length ?? 0;
    const hit = cellAt(e.clientX - rect.left, e.clientY - rect.top, CELL_SIZE, cols, this.history.length);
    if (!hit || hit.row === 0) {
      this.overlay = {};
    } else {
      const r = hit.row - 1;
      const parents: Array<[number, number]> = [];
      for (const c of [hit.col - 1, hit.col, hit.col + 1]) {
        if (c >= 0 && c < cols) parents.push([r, c]);
      }
      this.overlay = { highlight: parents };
    }
    this.draw();
  }

  private refresh(): void {
    const outcome = classify(this.history);
    this.badge.textContent = outcome.kind === "periodic"
      ? `periodic (period ${outcome.period})`
      : outcome.kind;
    this.badge.className = `badge ${outcome.kind}`;
    this.draw();
  }

  private draw(): void {
    this.renderer.draw(this.history, this.overlay);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.unsub();
    this.controls.destroy();
    this.truthTable.destroy();
    this.root.replaceChildren();
  }
}
