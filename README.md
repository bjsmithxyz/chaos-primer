# chaos-primer

An interactive elementary cellular-automaton simulator. Explore all 256 rules,
edit starting states, and step through the chaos concepts of Rule 22:
unpredictability, sensitive dependence on initial conditions, and convergence.

Built from a hand-drawn graph-paper walkthrough — turned into a live demo.

## Modes

- **Walkthrough** — a guided tour: order from a single seed, chaos from a random
  start, extinction, and the single-cell "box 20" mutation that makes life erupt.
  The step info box floats as a bottom-center overlay so the simulation stays
  front and center.
- **Explore** — sandbox any rule (default 22): editable start row, adjustable
  width/speed, a live truth table (click to edit the rule), trio-parent hover
  highlight, and an extinct / periodic / chaotic outcome readout. The control
  panel pins to the top-right and collapses to a ⚙ button, keeping the grid
  centered with no horizontal scroll.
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
