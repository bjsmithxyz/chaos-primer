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
