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
