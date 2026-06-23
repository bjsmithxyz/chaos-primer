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
