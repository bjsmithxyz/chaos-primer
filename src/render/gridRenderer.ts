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
