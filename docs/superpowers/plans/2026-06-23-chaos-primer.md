# chaos-primer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an interactive, deployable elementary cellular-automaton simulator that turns the Rule 22 chaos walkthrough into a live demo.

**Architecture:** A DOM-free pure engine (`src/engine`) computes generations and classifies behavior. A canvas renderer (`src/render`) draws history grids. A small observable store (`src/state.ts`) holds app state. UI widgets (`src/ui`) emit intent into the store. Four mode controllers (`src/modes`) compose engine + renderer + UI into the explore / sensitivity / convergence / walkthrough experiences. `src/main.ts` routes between modes.

**Tech Stack:** TypeScript (strict), Vite, Vitest (+ jsdom for DOM widgets), HTML `<canvas>`, GitHub Pages via GitHub Actions.

## Global Constraints

- TypeScript `strict` mode; `noUnusedLocals` and `noUnusedParameters` on.
- No UI framework. Dependencies limited to: `typescript`, `vite`, `vitest`, `jsdom`.
- Engine files (`src/engine/*`) MUST NOT reference the DOM or `window`.
- Cell rows are `Uint8Array`; `Cell = 0 | 1`; trio index = `(left<<2)|(center<<1)|right`, range 0–7.
- Vite `base` is `"/chaos-primer/"` (GitHub project-pages path).
- Default rule is **22**; default edge mode is **"book"** (zero-pad missing neighbor).
- Aesthetic: white paper canvas (thin grid lines, black cells) inside dark UI chrome, driven by CSS custom properties.
- Conventional Commits for messages. Commit after every task.

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vite.config.ts`
- Create: `index.html`
- Create: `src/main.ts`
- Create: `tests/smoke.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: a working `npm run dev`, `npm run build`, and `npm test`.

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "chaos-primer",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "typescript": "^5.4.0",
    "vite": "^5.2.0",
    "vitest": "^1.6.0",
    "jsdom": "^24.0.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "types": ["vitest/globals"],
    "skipLibCheck": true,
    "isolatedModules": true
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 3: Create `vite.config.ts`**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/chaos-primer/",
  test: {
    globals: true,
    environment: "node",
  },
});
```

- [ ] **Step 4: Create `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>chaos-primer · elementary cellular automata</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

- [ ] **Step 5: Create `src/main.ts` stub**

```ts
const app = document.querySelector<HTMLDivElement>("#app");
if (app) app.textContent = "chaos-primer";
```

- [ ] **Step 6: Create `tests/smoke.test.ts`**

```ts
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("runs the test runner", () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 7: Install and verify**

Run: `npm install && npm test`
Expected: install succeeds; vitest reports `1 passed`.

Run: `npm run build`
Expected: `tsc` passes and `vite build` writes `dist/`.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts index.html src/main.ts tests/smoke.test.ts
git commit -m "chore: scaffold Vite + TS + Vitest project"
```

---

### Task 2: Elementary CA engine

**Files:**
- Create: `src/engine/elementary.ts`
- Test: `tests/elementary.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `type Cell = 0 | 1`
  - `type Row = Uint8Array`
  - `type EdgeMode = "book" | "wrap"`
  - `ruleToTable(rule: number): Uint8Array` (8 entries, index 0–7)
  - `tableToRule(table: Uint8Array): number`
  - `step(row: Row, table: Uint8Array, edge: EdgeMode): Row`
  - `rowsEqual(a: Row, b: Row): boolean`
  - `isEmpty(row: Row): boolean`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import {
  ruleToTable,
  tableToRule,
  step,
  rowsEqual,
  isEmpty,
  type Row,
} from "../src/engine/elementary";

const r = (s: string): Row =>
  Uint8Array.from([...s].map((c) => (c === "1" ? 1 : 0)));

describe("ruleToTable / tableToRule", () => {
  it("decodes rule 22 to its 8-entry table", () => {
    // 22 = 0b00010110 -> bits for index 0..7
    expect([...ruleToTable(22)]).toEqual([0, 1, 1, 0, 1, 0, 0, 0]);
  });
  it("round-trips all 256 rules", () => {
    for (let n = 0; n < 256; n++) {
      expect(tableToRule(ruleToTable(n))).toBe(n);
    }
  });
  it("rejects out-of-range rules", () => {
    expect(() => ruleToTable(-1)).toThrow();
    expect(() => ruleToTable(256)).toThrow();
  });
});

describe("step (rule 22)", () => {
  const t22 = ruleToTable(22);
  it("grows a single centered cell (book edges)", () => {
    // 00100 -> trios: index2-> ... rule22 fills iff exactly one of trio set
    expect([...step(r("00100"), t22, "book")]).toEqual([0, 1, 1, 1, 0]);
  });
  it("reduces an all-ones row to all zeros (book edges)", () => {
    expect([...step(r("1111"), t22, "book")]).toEqual([0, 0, 0, 0]);
  });
  it("wrap edges use the opposite end as the neighbor", () => {
    // 1000 wrap: cell0 trio (left=row[3]=0,c=1,r=0)=index4->1; cell3 trio (0,0,left of wrap=row0=1)
    expect([...step(r("1000"), t22, "wrap")]).toEqual([1, 1, 0, 1]);
  });
});

describe("rowsEqual / isEmpty", () => {
  it("compares rows by content", () => {
    expect(rowsEqual(r("101"), r("101"))).toBe(true);
    expect(rowsEqual(r("101"), r("100"))).toBe(false);
    expect(rowsEqual(r("10"), r("100"))).toBe(false);
  });
  it("detects an empty row", () => {
    expect(isEmpty(r("000"))).toBe(true);
    expect(isEmpty(r("001"))).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/elementary.test.ts`
Expected: FAIL — module `../src/engine/elementary` not found.

- [ ] **Step 3: Implement `src/engine/elementary.ts`**

```ts
export type Cell = 0 | 1;
export type Row = Uint8Array;
export type EdgeMode = "book" | "wrap";

/** Build the 8-entry output lookup for an elementary rule (0-255).
 *  Index is the 3-bit trio value: (left<<2)|(center<<1)|right, range 0..7. */
export function ruleToTable(rule: number): Uint8Array {
  if (!Number.isInteger(rule) || rule < 0 || rule > 255) {
    throw new RangeError(`rule must be an integer 0-255, got ${rule}`);
  }
  const table = new Uint8Array(8);
  for (let i = 0; i < 8; i++) table[i] = (rule >> i) & 1;
  return table;
}

/** Inverse of ruleToTable. */
export function tableToRule(table: Uint8Array): number {
  let rule = 0;
  for (let i = 0; i < 8; i++) if (table[i]) rule |= 1 << i;
  return rule;
}

/** One generation.
 *  - "wrap": toroidal; the missing neighbor is the cell at the other end.
 *  - "book": the note's rule; the missing neighbor is treated as absent (0). */
export function step(row: Row, table: Uint8Array, edge: EdgeMode): Row {
  const n = row.length;
  const next = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    let left: number;
    let right: number;
    if (edge === "wrap") {
      left = row[(i - 1 + n) % n];
      right = row[(i + 1) % n];
    } else {
      left = i === 0 ? 0 : row[i - 1];
      right = i === n - 1 ? 0 : row[i + 1];
    }
    const trio = (left << 2) | (row[i] << 1) | right;
    next[i] = table[trio];
  }
  return next;
}

export function rowsEqual(a: Row, b: Row): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export function isEmpty(row: Row): boolean {
  for (let i = 0; i < row.length; i++) if (row[i]) return false;
  return true;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/elementary.test.ts`
Expected: PASS (all cases).

- [ ] **Step 5: Commit**

```bash
git add src/engine/elementary.ts tests/elementary.test.ts
git commit -m "feat(engine): elementary CA step, rule<->table, row helpers"
```

---

### Task 3: Outcome classifier

**Files:**
- Create: `src/engine/classify.ts`
- Test: `tests/classify.test.ts`

**Interfaces:**
- Consumes: `Row`, `rowsEqual`, `isEmpty` from `engine/elementary`.
- Produces:
  - `type Outcome = { kind: "extinct" } | { kind: "periodic"; period: number } | { kind: "chaotic" }`
  - `classify(history: Row[]): Outcome`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { classify } from "../src/engine/classify";
import type { Row } from "../src/engine/elementary";

const r = (s: string): Row =>
  Uint8Array.from([...s].map((c) => (c === "1" ? 1 : 0)));

describe("classify", () => {
  it("flags an all-zero latest row as extinct", () => {
    expect(classify([r("101"), r("000")])).toEqual({ kind: "extinct" });
  });
  it("flags a repeated earlier row as periodic with its period", () => {
    expect(classify([r("100"), r("010"), r("100")])).toEqual({
      kind: "periodic",
      period: 2,
    });
  });
  it("flags a stable nonzero row as periodic with period 1", () => {
    expect(classify([r("110"), r("110")])).toEqual({
      kind: "periodic",
      period: 1,
    });
  });
  it("flags a non-repeating non-empty history as chaotic", () => {
    expect(classify([r("100"), r("010"), r("001")])).toEqual({
      kind: "chaotic",
    });
  });
  it("prefers extinct over periodic when the latest row is empty", () => {
    expect(classify([r("000"), r("000")])).toEqual({ kind: "extinct" });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/classify.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/engine/classify.ts`**

```ts
import { isEmpty, rowsEqual, type Row } from "./elementary";

export type Outcome =
  | { kind: "extinct" }
  | { kind: "periodic"; period: number }
  | { kind: "chaotic" };

/** Classify a generated history (index 0 = initial state).
 *  - extinct: the latest row is all zeros.
 *  - periodic: the latest row repeats an earlier row; period = the gap.
 *  - chaotic: neither, within the supplied history. */
export function classify(history: Row[]): Outcome {
  if (history.length === 0) return { kind: "chaotic" };
  const last = history[history.length - 1];
  if (isEmpty(last)) return { kind: "extinct" };
  for (let i = history.length - 2; i >= 0; i--) {
    if (rowsEqual(history[i], last)) {
      return { kind: "periodic", period: history.length - 1 - i };
    }
  }
  return { kind: "chaotic" };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/classify.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/classify.ts tests/classify.test.ts
git commit -m "feat(engine): classify history as extinct/periodic/chaotic"
```

---

### Task 4: History comparison

**Files:**
- Create: `src/engine/compare.ts`
- Test: `tests/compare.test.ts`

**Interfaces:**
- Consumes: `Row`, `rowsEqual` from `engine/elementary`.
- Produces:
  - `firstDivergence(a: Row[], b: Row[]): number | null`
  - `convergenceRow(a: Row[], b: Row[]): number | null`

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import { firstDivergence, convergenceRow } from "../src/engine/compare";
import type { Row } from "../src/engine/elementary";

const r = (s: string): Row =>
  Uint8Array.from([...s].map((c) => (c === "1" ? 1 : 0)));

describe("firstDivergence", () => {
  it("returns the first differing index", () => {
    expect(firstDivergence([r("10"), r("11"), r("00")], [r("10"), r("01"), r("00")])).toBe(1);
  });
  it("returns null when identical over common length", () => {
    expect(firstDivergence([r("10"), r("11")], [r("10"), r("11"), r("00")])).toBeNull();
  });
});

describe("convergenceRow", () => {
  it("returns the start of the matching suffix", () => {
    // differ at row 0, identical from row 1 onward
    expect(convergenceRow([r("10"), r("11"), r("00")], [r("01"), r("11"), r("00")])).toBe(1);
  });
  it("returns 0 when identical throughout", () => {
    expect(convergenceRow([r("11"), r("00")], [r("11"), r("00")])).toBe(0);
  });
  it("returns null when the latest rows differ", () => {
    expect(convergenceRow([r("11"), r("00")], [r("11"), r("01")])).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/compare.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/engine/compare.ts`**

```ts
import { rowsEqual, type Row } from "./elementary";

/** First row index where a and b differ, or null if equal over common length. */
export function firstDivergence(a: Row[], b: Row[]): number | null {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (!rowsEqual(a[i], b[i])) return i;
  return null;
}

/** First row index from which a and b are identical for the rest of the common
 *  range (they have converged), or null if their latest common rows differ. */
export function convergenceRow(a: Row[], b: Row[]): number | null {
  const n = Math.min(a.length, b.length);
  if (n === 0) return null;
  let i = n - 1;
  if (!rowsEqual(a[i], b[i])) return null;
  while (i > 0 && rowsEqual(a[i - 1], b[i - 1])) i--;
  return i;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/compare.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/compare.ts tests/compare.test.ts
git commit -m "feat(engine): firstDivergence and convergenceRow"
```

---

### Task 5: Observable state store

**Files:**
- Create: `src/state.ts`
- Test: `tests/state.test.ts`

**Interfaces:**
- Consumes: `EdgeMode`, `Row` from `engine/elementary`.
- Produces:
  - `type Mode = "explore" | "sensitivity" | "convergence" | "walkthrough"`
  - `interface AppState { rule; width; startRow; edge; speed; running; mode }`
  - `class Store` with `get(): AppState`, `set(patch: Partial<AppState>): void`, `subscribe(fn): () => void`

- [ ] **Step 1: Write failing tests**

```ts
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/state.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/state.ts`**

```ts
import type { EdgeMode, Row } from "./engine/elementary";

export type Mode = "explore" | "sensitivity" | "convergence" | "walkthrough";

export interface AppState {
  rule: number;
  width: number;
  startRow: Row;
  edge: EdgeMode;
  speed: number; // generations per second
  running: boolean;
  mode: Mode;
}

type Listener = (state: AppState) => void;

export class Store {
  private state: AppState;
  private listeners = new Set<Listener>();

  constructor(initial: AppState) {
    this.state = initial;
  }

  get(): AppState {
    return this.state;
  }

  set(patch: Partial<AppState>): void {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/state.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/state.ts tests/state.test.ts
git commit -m "feat: observable app state store"
```

---

### Task 6: Grid renderer + hit-testing

**Files:**
- Create: `src/render/gridRenderer.ts`
- Test: `tests/gridRenderer.test.ts`

**Interfaces:**
- Consumes: `Row` from `engine/elementary`.
- Produces:
  - `interface RenderTheme`, `const PAPER_THEME: RenderTheme`
  - `interface Overlays { highlight?: [number, number][]; diff?: [number, number][] }`
  - `cellAt(px, py, cellSize, cols, rows): { row: number; col: number } | null`
  - `class GridRenderer` with `constructor(canvas, cellSize, theme?)`, `setCellSize(size)`, `draw(history: Row[], overlays?: Overlays): void`

Note: `cellAt` is pure and unit-tested. `GridRenderer.draw` touches canvas and is verified manually in later mode tasks.

- [ ] **Step 1: Write failing tests for `cellAt`**

```ts
import { describe, it, expect } from "vitest";
import { cellAt } from "../src/render/gridRenderer";

describe("cellAt", () => {
  it("maps pixels to a cell", () => {
    expect(cellAt(25, 5, 10, 9, 4)).toEqual({ row: 0, col: 2 });
    expect(cellAt(0, 35, 10, 9, 4)).toEqual({ row: 3, col: 0 });
  });
  it("returns null outside the grid", () => {
    expect(cellAt(-1, 5, 10, 9, 4)).toBeNull();
    expect(cellAt(95, 5, 10, 9, 4)).toBeNull(); // col 9 >= cols 9
    expect(cellAt(5, 45, 10, 9, 4)).toBeNull(); // row 4 >= rows 4
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/gridRenderer.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/render/gridRenderer.ts`**

```ts
import type { Row } from "../engine/elementary";

export interface RenderTheme {
  background: string;
  gridLine: string;
  cell: string;
  highlight: string;
  diff: string;
}

export const PAPER_THEME: RenderTheme = {
  background: "#ffffff",
  gridLine: "#d3d3d3",
  cell: "#141414",
  highlight: "rgba(224, 168, 0, 0.45)",
  diff: "rgba(214, 48, 48, 0.55)",
};

export interface Overlays {
  highlight?: Array<[row: number, col: number]>;
  diff?: Array<[row: number, col: number]>;
}

/** Map a CSS-pixel coordinate (relative to the canvas top-left) to a grid cell,
 *  or null if outside the drawn area. Pure — no canvas required. */
export function cellAt(
  px: number,
  py: number,
  cellSize: number,
  cols: number,
  rows: number,
): { row: number; col: number } | null {
  if (px < 0 || py < 0) return null;
  const col = Math.floor(px / cellSize);
  const row = Math.floor(py / cellSize);
  if (col < 0 || col >= cols || row < 0 || row >= rows) return null;
  return { row, col };
}

export class GridRenderer {
  private ctx: CanvasRenderingContext2D;

  constructor(
    private canvas: HTMLCanvasElement,
    private cellSize: number,
    private theme: RenderTheme = PAPER_THEME,
  ) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2d canvas context unavailable");
    this.ctx = ctx;
  }

  setCellSize(size: number): void {
    this.cellSize = size;
  }

  private resize(cols: number, rows: number): void {
    const dpr = window.devicePixelRatio || 1;
    const cssW = cols * this.cellSize;
    const cssH = rows * this.cellSize;
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  draw(history: Row[], overlays: Overlays = {}): void {
    const rows = history.length;
    const cols = rows > 0 ? history[0].length : 0;
    if (rows === 0 || cols === 0) return;
    const s = this.cellSize;
    this.resize(cols, rows);
    const ctx = this.ctx;
    const theme = this.theme;

    ctx.fillStyle = theme.background;
    ctx.fillRect(0, 0, cols * s, rows * s);

    ctx.fillStyle = theme.cell;
    for (let row = 0; row < rows; row++) {
      const cells = history[row];
      for (let col = 0; col < cols; col++) {
        if (cells[col]) ctx.fillRect(col * s, row * s, s, s);
      }
    }

    if (overlays.highlight) this.fillCells(overlays.highlight, theme.highlight, s);
    if (overlays.diff) this.fillCells(overlays.diff, theme.diff, s);

    ctx.strokeStyle = theme.gridLine;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= cols; c++) {
      const x = Math.round(c * s) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, rows * s);
    }
    for (let r = 0; r <= rows; r++) {
      const y = Math.round(r * s) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(cols * s, y);
    }
    ctx.stroke();
  }

  private fillCells(cells: Array<[number, number]>, color: string, s: number): void {
    this.ctx.fillStyle = color;
    for (const [row, col] of cells) this.ctx.fillRect(col * s, row * s, s, s);
  }
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/gridRenderer.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/render/gridRenderer.ts tests/gridRenderer.test.ts
git commit -m "feat(render): graph-paper grid renderer + cellAt hit-testing"
```

---

### Task 7: DOM helper

**Files:**
- Create: `src/ui/dom.ts`
- Test: `tests/dom.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `el(tag, props?, children?): HTMLElement` typed by tag name.

- [ ] **Step 1: Write failing test (jsdom)**

```ts
// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import { el } from "../src/ui/dom";

describe("el", () => {
  it("creates an element with props and children", () => {
    const node = el("button", { className: "x", type: "button" }, ["hi"]);
    expect(node.tagName).toBe("BUTTON");
    expect(node.className).toBe("x");
    expect(node.textContent).toBe("hi");
  });
  it("appends element children", () => {
    const parent = el("div", {}, [el("span", { textContent: "a" })]);
    expect(parent.querySelector("span")?.textContent).toBe("a");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/dom.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/ui/dom.ts`**

```ts
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: Array<Node | string> = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const child of children) node.append(child);
  return node;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/dom.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/dom.ts tests/dom.test.ts
git commit -m "feat(ui): typed el() DOM helper"
```

---

### Task 8: Truth-table widget

**Files:**
- Create: `src/ui/truthTable.ts`
- Test: `tests/truthTable.test.ts`

**Interfaces:**
- Consumes: `ruleToTable`, `tableToRule` from `engine/elementary`; `Store` from `state`; `el` from `ui/dom`.
- Produces: `class TruthTable` with `constructor(container: HTMLElement, store: Store)`, `destroy(): void`.

Behavior: renders 8 trio buttons (index 7→0). Each shows the 3 parent boxes and the current output box. Clicking a button flips that trio's output and writes the new rule number back into the store (bidirectional with the rule input).

- [ ] **Step 1: Write failing test (jsdom)**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/truthTable.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/ui/truthTable.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/truthTable.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/truthTable.ts tests/truthTable.test.ts
git commit -m "feat(ui): bidirectional truth-table widget"
```

---

### Task 9: Control panel

**Files:**
- Create: `src/ui/controls.ts`
- Test: `tests/controls.test.ts`

**Interfaces:**
- Consumes: `Store` from `state`; `el` from `ui/dom`.
- Produces:
  - `interface ControlActions { step(): void; reset(): void; randomize(): void }`
  - `class Controls` with `constructor(container, store, actions)`, `destroy(): void`.

Behavior: builds rule input (number 0–255), width input, speed slider, edge toggle, and Play/Pause, Step, Reset, Randomize buttons. Rule/width/speed/edge write to the store (with clamping). Play/Pause toggles `running`. Step/Reset/Randomize call the supplied actions. The panel syncs its inputs when the store changes (e.g. truth-table edits change the rule).

- [ ] **Step 1: Write failing test (jsdom)**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/controls.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/ui/controls.ts`**

```ts
import type { Store } from "../state";
import { el } from "./dom";

export interface ControlActions {
  step(): void;
  reset(): void;
  randomize(): void;
}

const clamp = (n: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, n));

export class Controls {
  private root: HTMLElement;
  private unsub: () => void;
  private ruleInput: HTMLInputElement;
  private widthInput: HTMLInputElement;
  private speedInput: HTMLInputElement;
  private edgeInput: HTMLInputElement;
  private playButton: HTMLButtonElement;

  constructor(container: HTMLElement, private store: Store, actions: ControlActions) {
    this.ruleInput = el("input", { name: "rule", type: "number", min: "0", max: "255" });
    this.widthInput = el("input", { name: "width", type: "number", min: "3", max: "601" });
    this.speedInput = el("input", { name: "speed", type: "range", min: "1", max: "60" });
    this.edgeInput = el("input", { name: "edge", type: "checkbox" });
    this.playButton = el("button", { name: "play", type: "button", textContent: "Play" });

    const step = el("button", { name: "step", type: "button", textContent: "Step" });
    const reset = el("button", { name: "reset", type: "button", textContent: "Reset" });
    const randomize = el("button", { name: "randomize", type: "button", textContent: "Randomize" });

    this.ruleInput.addEventListener("input", () => {
      const n = clamp(Math.round(Number(this.ruleInput.value) || 0), 0, 255);
      this.store.set({ rule: n });
    });
    this.widthInput.addEventListener("input", () => {
      const n = clamp(Math.round(Number(this.widthInput.value) || 3), 3, 601);
      this.store.set({ width: n });
    });
    this.speedInput.addEventListener("input", () => {
      this.store.set({ speed: clamp(Number(this.speedInput.value) || 1, 1, 60) });
    });
    this.edgeInput.addEventListener("change", () => {
      this.store.set({ edge: this.edgeInput.checked ? "wrap" : "book" });
    });
    this.playButton.addEventListener("click", () => {
      this.store.set({ running: !this.store.get().running });
    });
    step.addEventListener("click", () => actions.step());
    reset.addEventListener("click", () => actions.reset());
    randomize.addEventListener("click", () => actions.randomize());

    this.root = el("div", { className: "controls" }, [
      labeled("Rule", this.ruleInput),
      labeled("Width", this.widthInput),
      labeled("Speed", this.speedInput),
      labeled("Wrap edges", this.edgeInput),
      this.playButton, step, reset, randomize,
    ]);
    container.append(this.root);

    this.unsub = store.subscribe((s) => this.sync(s));
    this.sync(store.get());
  }

  private sync(s: ReturnType<Store["get"]>): void {
    if (this.ruleInput.value !== String(s.rule)) this.ruleInput.value = String(s.rule);
    if (this.widthInput.value !== String(s.width)) this.widthInput.value = String(s.width);
    if (this.speedInput.value !== String(s.speed)) this.speedInput.value = String(s.speed);
    this.edgeInput.checked = s.edge === "wrap";
    this.playButton.textContent = s.running ? "Pause" : "Play";
  }

  destroy(): void {
    this.unsub();
    this.root.remove();
  }
}

function labeled(text: string, control: HTMLElement): HTMLElement {
  return el("label", { className: "field" }, [
    el("span", { className: "field-label", textContent: text }),
    control,
  ]);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/controls.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/controls.ts tests/controls.test.ts
git commit -m "feat(ui): control panel wired to store + actions"
```

---

### Task 10: Preset starting states

**Files:**
- Create: `src/presets.ts`
- Test: `tests/presets.test.ts`

**Interfaces:**
- Consumes: `Row`, `ruleToTable`, `step`, `isEmpty` from `engine/elementary`.
- Produces:
  - `empty(width): Row`, `singleCenter(width): Row`, `fromBits(bits: string): Row`,
    `randomRow(width, rng?): Row`
  - `MUTATION_WIDTH`, `MUTATION_BOX`, `MUTATION_INDEX`, `mutationBase(): Row`, `mutationVariant(): Row`

Note: the mutation pair is the note's "box 20" beat, reduced to its provable core — an all-open row stays extinct; flipping the single box-20 cell seeds one live cell, which Rule 22 grows without dying. This guarantees the sensitive-dependence demo deterministically.

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from "vitest";
import {
  empty, singleCenter, fromBits, randomRow,
  mutationBase, mutationVariant, MUTATION_INDEX, MUTATION_WIDTH,
} from "../src/presets";
import { ruleToTable, step, isEmpty, type Row } from "../src/engine/elementary";

function runRule22(start: Row, generations: number): Row {
  const t = ruleToTable(22);
  let row = start;
  for (let i = 0; i < generations; i++) row = step(row, t, "book");
  return row;
}

describe("basic presets", () => {
  it("singleCenter sets exactly the middle cell", () => {
    const row = singleCenter(7);
    expect([...row]).toEqual([0, 0, 0, 1, 0, 0, 0]);
  });
  it("fromBits parses a bit string", () => {
    expect([...fromBits("1001")]).toEqual([1, 0, 0, 1]);
  });
  it("randomRow is deterministic under an injected rng", () => {
    const rng = () => 0.9; // always >= 0.5 -> 0
    expect([...randomRow(4, rng)]).toEqual([0, 0, 0, 0]);
  });
});

describe("mutation pair (sensitive dependence)", () => {
  it("variant differs from base by exactly one cell, at box 20", () => {
    const a = mutationBase();
    const b = mutationVariant();
    expect(a.length).toBe(MUTATION_WIDTH);
    let diffs = 0;
    let diffIndex = -1;
    for (let i = 0; i < MUTATION_WIDTH; i++) if (a[i] !== b[i]) { diffs++; diffIndex = i; }
    expect(diffs).toBe(1);
    expect(diffIndex).toBe(MUTATION_INDEX);
  });
  it("base stays extinct but the variant survives under rule 22", () => {
    expect(isEmpty(runRule22(mutationBase(), 10))).toBe(true);
    expect(isEmpty(runRule22(mutationVariant(), 10))).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/presets.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/presets.ts`**

```ts
import type { Row } from "./engine/elementary";

export function empty(width: number): Row {
  return new Uint8Array(width);
}

export function singleCenter(width: number): Row {
  const row = new Uint8Array(width);
  row[Math.floor(width / 2)] = 1;
  return row;
}

export function fromBits(bits: string): Row {
  const row = new Uint8Array(bits.length);
  for (let i = 0; i < bits.length; i++) row[i] = bits[i] === "1" ? 1 : 0;
  return row;
}

export function randomRow(width: number, rng: () => number = Math.random): Row {
  const row = new Uint8Array(width);
  for (let i = 0; i < width; i++) row[i] = rng() < 0.5 ? 1 : 0;
  return row;
}

// "Box 20" mutation beat from the note ---------------------------------------
export const MUTATION_WIDTH = 25;
export const MUTATION_BOX = 20; // 1-based, as in the note
export const MUTATION_INDEX = MUTATION_BOX - 1;

/** Nonviable starting state: all open -> stays extinct under rule 22. */
export function mutationBase(): Row {
  return empty(MUTATION_WIDTH);
}

/** Same row with box 20 filled: one live cell that rule 22 grows indefinitely. */
export function mutationVariant(): Row {
  const row = mutationBase();
  row[MUTATION_INDEX] = 1;
  return row;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/presets.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/presets.ts tests/presets.test.ts
git commit -m "feat: preset starting states incl. box-20 mutation pair"
```

---

### Task 11: Explore mode + run loop

**Files:**
- Create: `src/modes/explore.ts`
- Modify: `src/main.ts` (temporary bootstrap to exercise the mode)
- Create: `src/style.css`

**Interfaces:**
- Consumes: `Store`; `GridRenderer`, `cellAt`, `Overlays` from `render/gridRenderer`; `ruleToTable`, `step`, `Row` from `engine/elementary`; `classify` from `engine/classify`; `Controls`, `ControlActions` from `ui/controls`; `TruthTable` from `ui/truthTable`; `randomRow` from `presets`; `el` from `ui/dom`.
- Produces: `class ExploreMode` with `constructor(root: HTMLElement, store: Store)`, `destroy(): void`.

Behavior: owns a `history: Row[]` ring buffer (cap `maxRows = 400`). Builds canvas + controls + truth table + an outcome badge. A `requestAnimationFrame` loop advances one generation every `1000/speed` ms while `running`. Hovering a generated cell (row > 0) highlights its three parent cells in the row above. Store changes to rule/width/edge/startRow reset the history; toggling `running` is read by the loop.

This task is verified manually in the browser (canvas rendering is not unit-tested per the spec).

- [ ] **Step 1: Implement `src/modes/explore.ts`**

```ts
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
    this.truthTable = new TruthTable(sidebar, store);
    this.controls = new Controls(sidebar, store, {
      step: () => this.stepOnce(),
      reset: () => this.reset(),
      randomize: () => store.set({ startRow: randomRow(store.get().width) }),
    });
    sidebar.append(el("div", { className: "badge-row" }, [
      el("span", { textContent: "Outcome: " }), this.badge,
    ]));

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

  private onState(s: ReturnType<Store["get"]>, prev?: ReturnType<Store["get"]>): void {
    if (!prev) return;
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
```

- [ ] **Step 2: Update `Store` to pass the previous state to listeners**

The explore mode's `onState` needs the prior state. Modify `src/state.ts` `set` and the `Listener` type:

```ts
type Listener = (state: AppState, prev: AppState) => void;
```

and in `set`:

```ts
  set(patch: Partial<AppState>): void {
    const prev = this.state;
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state, prev);
  }
```

Then update `tests/state.test.ts` "merges patches and notifies subscribers" to also assert prev:

```ts
    store.subscribe((s, prev) => { void s; expect(prev.rule).toBe(22); });
```

Run: `npx vitest run tests/state.test.ts`
Expected: PASS.

- [ ] **Step 3: Replace `src/main.ts` with an explore bootstrap**

```ts
import { Store } from "./state";
import { ExploreMode } from "./modes/explore";
import { singleCenter } from "./presets";
import "./style.css";

const WIDTH = 121;
const app = document.querySelector<HTMLDivElement>("#app")!;

const store = new Store({
  rule: 22,
  width: WIDTH,
  startRow: singleCenter(WIDTH),
  edge: "book",
  speed: 20,
  running: false,
  mode: "explore",
});

new ExploreMode(app, store);
```

- [ ] **Step 4: Create `src/style.css`**

```css
:root {
  --chrome-bg: #14171c;
  --chrome-panel: #1d222b;
  --chrome-text: #e6e9ef;
  --chrome-accent: #6db2ff;
  --paper-bg: #ffffff;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  font: 14px/1.4 system-ui, sans-serif;
  background: var(--chrome-bg);
  color: var(--chrome-text);
}
.mode { display: flex; gap: 16px; padding: 16px; align-items: flex-start; }
.stage { overflow: auto; max-height: calc(100vh - 32px); background: var(--paper-bg); padding: 8px; border-radius: 6px; }
.grid-canvas { display: block; image-rendering: pixelated; }
.sidebar { width: 280px; display: flex; flex-direction: column; gap: 16px; }
.controls, .truth-table, .badge-row { background: var(--chrome-panel); padding: 12px; border-radius: 6px; }
.controls { display: flex; flex-direction: column; gap: 8px; }
.field { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.controls button { background: #2a313d; color: var(--chrome-text); border: 1px solid #39414f; border-radius: 4px; padding: 6px 10px; cursor: pointer; }
.controls button:hover { border-color: var(--chrome-accent); }
input[type="number"], input[type="range"] { background: #11141a; color: var(--chrome-text); border: 1px solid #39414f; border-radius: 4px; padding: 4px; }
.truth-table { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.trio { display: flex; flex-direction: column; align-items: center; gap: 4px; background: #11141a; border: 1px solid #39414f; border-radius: 4px; padding: 6px; cursor: pointer; }
.parents { display: flex; gap: 2px; }
.box { width: 12px; height: 12px; border: 1px solid #555; display: inline-block; }
.box.filled { background: #141414; }
.box.open { background: #ffffff; }
.result .box { width: 16px; height: 16px; }
.badge { padding: 2px 8px; border-radius: 10px; background: #2a313d; }
.badge.extinct { background: #4a2230; }
.badge.periodic { background: #2a3b4a; }
.badge.chaotic { background: #3a2a4a; }
```

- [ ] **Step 5: Manual verification**

Run: `npm run dev`, open the served URL.
Confirm:
- A Sierpinski-style triangle grows when you press Play (rule 22, single center cell).
- Editing the rule number (try 90, 110, 30) changes the pattern; the truth table reflects it, and clicking truth-table boxes changes the rule number.
- Hovering a cell highlights the three parent cells above it.
- The outcome badge shows `chaotic`/`periodic`/`extinct` appropriately (e.g. rule 22 from a single cell → chaotic; rule 0 → extinct).
- Reset, Step, Randomize, Speed, and the Wrap-edges toggle behave.

Run: `npm test`
Expected: all suites PASS.

- [ ] **Step 6: Commit**

```bash
git add src/modes/explore.ts src/main.ts src/style.css src/state.ts tests/state.test.ts
git commit -m "feat(modes): explore mode with run loop, hover highlight, outcome badge"
```

---

### Task 12: Sensitivity mode

**Files:**
- Create: `src/modes/sensitivity.ts`
- Test: `tests/sensitivity.test.ts`

**Interfaces:**
- Consumes: `Store`; `GridRenderer`, `cellAt` from `render/gridRenderer`; `ruleToTable`, `step`, `Row` from `engine/elementary`; `firstDivergence` from `engine/compare`; `mutationBase`, `mutationVariant` from `presets`; `el` from `ui/dom`.
- Produces:
  - `runBoth(start: Row, rule: number, edge, generations): { a: Row[]; b: Row[]; flippedIndex: number }` — pure helper that builds two histories from `start` and `start` with one flipped cell (unit-tested).
  - `class SensitivityMode` with `constructor(root, store)`, `destroy()` (manual-verified).

Behavior: two boards side by side. Board A starts from a chosen row; board B from the same row with one user-clicked cell flipped. Both run the current rule in lockstep. The diff between the two histories is drawn as an overlay on board B, and the first divergence row is reported.

- [ ] **Step 1: Write failing test for the pure helper**

```ts
import { describe, it, expect } from "vitest";
import { runBoth } from "../src/modes/sensitivity";
import { firstDivergence } from "../src/engine/compare";
import { mutationVariant, MUTATION_INDEX } from "../src/presets";

describe("runBoth", () => {
  it("builds two histories that differ only by the flipped cell at row 0", () => {
    const { a, b, flippedIndex } = runBoth(mutationVariant(), 22, "book", 5, MUTATION_INDEX);
    expect(flippedIndex).toBe(MUTATION_INDEX);
    expect(a.length).toBe(6); // start + 5 generations
    expect(b.length).toBe(6);
    // row 0 differs at exactly the flipped index
    expect(firstDivergence(a, b)).toBe(0);
    expect(a[0][MUTATION_INDEX]).not.toBe(b[0][MUTATION_INDEX]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/sensitivity.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/modes/sensitivity.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/sensitivity.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modes/sensitivity.ts tests/sensitivity.test.ts
git commit -m "feat(modes): sensitivity mode with diff overlay"
```

---

### Task 13: Convergence mode

**Files:**
- Create: `src/modes/convergence.ts`
- Test: `tests/convergence.test.ts`

**Interfaces:**
- Consumes: `Store`; `GridRenderer` from `render/gridRenderer`; `ruleToTable`, `step`, `Row`, `EdgeMode` from `engine/elementary`; `convergenceRow` from `engine/compare`; `fromBits`, `randomRow` from `presets`; `el` from `ui/dom`.
- Produces:
  - `buildHistories(starts: Row[], rule, edge, generations): Row[][]` — pure helper (unit-tested).
  - `class ConvergenceMode` with `constructor(root, store)`, `destroy()` (manual-verified).

Behavior: renders N starting rows (default: a few presets + random) under the current rule, each as its own board, and reports for each pair whether/where they converge using `convergenceRow`.

- [ ] **Step 1: Write failing test for the pure helper**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/convergence.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/modes/convergence.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/convergence.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modes/convergence.ts tests/convergence.test.ts
git commit -m "feat(modes): convergence mode with convergence detection"
```

---

### Task 14: Walkthrough mode

**Files:**
- Create: `src/modes/walkthrough.ts`
- Test: `tests/walkthrough.test.ts`

**Interfaces:**
- Consumes: `Store`; `singleCenter`, `randomRow`, `mutationBase`, `mutationVariant` from `presets`; `el` from `ui/dom`.
- Produces:
  - `interface WalkStep { title: string; body: string; apply(store: Store): void }`
  - `STEPS: WalkStep[]`
  - `class WalkthroughMode` with `constructor(root, store)`, `destroy()`.

Behavior: a scripted list of steps mirroring the note. Each step has explanatory text and an `apply` that sets the store (rule, width, start row, running). Prev/Next buttons move through the steps and call `apply`. The actual automaton is rendered by switching the store to `mode: "explore"`'s view — for simplicity this mode hosts its own `ExploreMode` instance and just drives the store.

- [ ] **Step 1: Write failing test for STEPS**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/walkthrough.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/modes/walkthrough.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/walkthrough.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/modes/walkthrough.ts tests/walkthrough.test.ts
git commit -m "feat(modes): scripted walkthrough mirroring the note"
```

---

### Task 15: Mode router + app shell

**Files:**
- Modify: `src/main.ts`
- Modify: `src/style.css` (append mode-router + multi-board styles)

**Interfaces:**
- Consumes: `Store`, `Mode`; all four mode classes; `singleCenter` from `presets`.
- Produces: a top tab bar that switches modes by destroying the current mode controller and constructing the next into a fresh host element.

- [ ] **Step 1: Replace `src/main.ts` with the router**

```ts
import { Store, type Mode } from "./state";
import { ExploreMode } from "./modes/explore";
import { SensitivityMode } from "./modes/sensitivity";
import { ConvergenceMode } from "./modes/convergence";
import { WalkthroughMode } from "./modes/walkthrough";
import { singleCenter } from "./presets";
import { el } from "./ui/dom";
import "./style.css";

interface ModeController { destroy(): void }
type ModeFactory = (root: HTMLElement, store: Store) => ModeController;

const FACTORIES: Record<Mode, ModeFactory> = {
  explore: (root, store) => new ExploreMode(root, store),
  sensitivity: (root, store) => new SensitivityMode(root, store),
  convergence: (root, store) => new ConvergenceMode(root, store),
  walkthrough: (root, store) => new WalkthroughMode(root, store),
};

const LABELS: Record<Mode, string> = {
  walkthrough: "Walkthrough",
  explore: "Explore",
  sensitivity: "Sensitivity",
  convergence: "Convergence",
};

const WIDTH = 121;
const app = document.querySelector<HTMLDivElement>("#app")!;

const store = new Store({
  rule: 22,
  width: WIDTH,
  startRow: singleCenter(WIDTH),
  edge: "book",
  speed: 20,
  running: false,
  mode: "walkthrough",
});

const host = el("div", { className: "mode-host" });
const tabs = el("div", { className: "tabs" });
const tabButtons: Partial<Record<Mode, HTMLButtonElement>> = {};
let current: ModeController | null = null;

function activate(mode: Mode): void {
  if (current) current.destroy();
  host.replaceChildren();
  store.set({ mode, running: false });
  current = FACTORIES[mode](host, store);
  for (const m of Object.keys(tabButtons) as Mode[]) {
    tabButtons[m]!.classList.toggle("active", m === mode);
  }
}

for (const mode of ["walkthrough", "explore", "sensitivity", "convergence"] as Mode[]) {
  const button = el("button", { type: "button", textContent: LABELS[mode] });
  button.addEventListener("click", () => activate(mode));
  tabButtons[mode] = button;
  tabs.append(button);
}

app.append(el("header", { className: "app-header" }, [
  el("h1", { textContent: "chaos-primer" }), tabs,
]), host);

activate("walkthrough");
```

- [ ] **Step 2: Append router/board styles to `src/style.css`**

```css
.app-header { display: flex; align-items: baseline; gap: 24px; padding: 12px 16px; background: var(--chrome-panel); }
.app-header h1 { font-size: 18px; margin: 0; }
.tabs { display: flex; gap: 4px; }
.tabs button { background: transparent; color: var(--chrome-text); border: 1px solid #39414f; border-radius: 4px; padding: 6px 12px; cursor: pointer; }
.tabs button.active { background: var(--chrome-accent); color: #06101c; border-color: var(--chrome-accent); }
.boards, .convergence-grid { display: flex; flex-wrap: wrap; gap: 16px; padding: 16px; }
.convergence-grid { display: grid; grid-template-columns: repeat(2, auto); }
figure { margin: 0; background: var(--paper-bg); padding: 8px; border-radius: 6px; }
figcaption { color: #333; font-size: 12px; margin-bottom: 4px; }
.info { padding: 0 16px; color: #c2c8d2; }
.walk-panel { background: var(--chrome-panel); padding: 16px; border-radius: 6px; margin: 16px; }
.walk-title { margin: 0 0 8px; }
.walk-nav { display: flex; align-items: center; gap: 12px; margin-top: 12px; }
.walk-nav button { background: #2a313d; color: var(--chrome-text); border: 1px solid #39414f; border-radius: 4px; padding: 6px 12px; cursor: pointer; }
```

- [ ] **Step 3: Manual verification**

Run: `npm run dev`
Confirm:
- App opens on the Walkthrough; Prev/Next move through all five steps and the canvas reflects each.
- Tabs switch to Explore, Sensitivity, Convergence; each renders and is interactive; switching tabs does not leave a runaway animation (only the active mode animates).
- No console errors on tab switches.

Run: `npm test` and `npm run build`
Expected: tests PASS; build succeeds.

- [ ] **Step 4: Commit**

```bash
git add src/main.ts src/style.css
git commit -m "feat: mode router and app shell"
```

---

### Task 16: GitHub Pages deploy + README

**Files:**
- Create: `.github/workflows/deploy.yml`
- Create: `README.md`

**Interfaces:**
- Consumes: the `npm run build` output in `dist/` and the `base: "/chaos-primer/"` from `vite.config.ts`.
- Produces: an automated Pages deploy on push to `main`, and project documentation.

- [ ] **Step 1: Create `.github/workflows/deploy.yml`**

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

- [ ] **Step 2: Create `README.md`**

```markdown
# chaos-primer

An interactive elementary cellular-automaton simulator. Explore all 256 rules,
edit starting states, and step through the chaos concepts of Rule 22:
unpredictability, sensitive dependence on initial conditions, and convergence.

Built from a hand-drawn graph-paper walkthrough — turned into a live demo.

## Modes

- **Walkthrough** — a guided tour: order from a single seed, chaos from a random
  start, extinction, and the single-cell "box 20" mutation that makes life erupt.
- **Explore** — sandbox any rule (default 22): editable start row, adjustable
  width/speed, a live truth table (click to edit the rule), trio-parent hover
  highlight, and an extinct / periodic / chaotic outcome readout.
- **Sensitivity** — two boards from near-identical starts; flip one cell and see
  where they diverge.
- **Convergence** — several different starts under one rule; detect when two
  settle into the same pattern.

## Develop

```bash
npm install
npm run dev      # local dev server
npm test         # unit tests (engine + widgets)
npm run build    # type-check + production build to dist/
```

## Deploy

Pushing to `main` builds and publishes to GitHub Pages via
`.github/workflows/deploy.yml`. Enable Pages (Settings → Pages → Source:
GitHub Actions). The live demo is served at `https://<your-username>.github.io/chaos-primer/`.

## Architecture

- `src/engine/` — pure, DOM-free CA logic (step, classify, compare). Unit-tested.
- `src/render/` — canvas grid renderer.
- `src/ui/` — control panel and truth-table widgets.
- `src/modes/` — the four experiences, composed over the engine.
- `src/state.ts` — a small observable store; `src/main.ts` — the mode router.
```

- [ ] **Step 3: Verify build locally**

Run: `npm run build && npm run preview`
Expected: build succeeds; preview serves the app under the `/chaos-primer/` base path without 404s on assets.

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/deploy.yml README.md
git commit -m "ci: GitHub Pages deploy workflow + README"
```

---

## Self-Review

**Spec coverage:**
- Elementary engine, all 256 rules, rule↔table → Task 2. ✓
- Both edge modes (book/wrap) → Task 2. ✓
- Outcome classifier → Task 3. ✓
- Convergence/divergence comparison → Task 4. ✓
- Observable state store → Task 5. ✓
- Graph-paper canvas renderer + DPR + overlays + hit-testing → Task 6. ✓
- Truth table (clickable, bidirectional) → Task 8. ✓
- Control panel (rule/width/speed/edge/play/step/reset/randomize) → Task 9. ✓
- Presets from the note's figures incl. box-20 mutation → Task 10. ✓
- Explore mode (hover highlight, outcome badge, run loop) → Task 11. ✓
- Sensitivity mode (flip one cell, diff overlay) → Task 12. ✓
- Convergence mode → Task 13. ✓
- Walkthrough mode mirroring the note → Task 14. ✓
- Mode router + dark-chrome/paper aesthetic → Tasks 11 & 15. ✓
- Vitest on engine → Tasks 2–4 (+ presets, widgets). ✓
- GitHub Pages deploy + README → Task 16. ✓
- Game of Life is explicitly out of scope (v2). ✓

**Placeholder scan:** No "TBD"/"TODO"/"handle edge cases" left; every code step is complete. The README's `<your-username>` is a user-supplied deploy value, not an implementation gap.

**Type consistency:** `Row`/`Cell`/`EdgeMode` from `elementary` are used consistently. `Store.subscribe` listener signature `(state, prev)` is introduced in Task 11 Step 2 and consumed by `ExploreMode.onState`; `tests/state.test.ts` is updated in the same step. `runBoth`/`buildHistory`/`buildHistories` names are distinct and used consistently. `Overlays`, `cellAt`, `GridRenderer.draw` signatures match across renderer and modes.
