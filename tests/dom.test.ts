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
