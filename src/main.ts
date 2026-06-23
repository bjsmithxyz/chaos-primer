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
