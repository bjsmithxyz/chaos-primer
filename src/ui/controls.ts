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
