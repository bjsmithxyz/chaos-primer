# chaos-primer — design spec

**Date:** 2026-06-23
**Status:** Approved (design); pending implementation plan

## Summary

An interactive, browser-based elementary cellular-automaton simulator built as a
portfolio piece. It turns the static "Chaoticism You Can Do at Home" note (a manual
graph-paper walkthrough of Rule 22) into a live, explorable demo. Users can run any of
the 256 elementary rules, edit starting states, and step through guided demonstrations
of the chaos concepts the note describes: unpredictability, sensitive dependence on
initial conditions, and convergence.

The source note and its figures are **reference only** — used to derive preset starting
states and to script the walkthrough. No note content is copied into the app.

## Goals

- Deployable, polished, public-facing (GitHub Pages).
- Faithful to the note's pedagogy: Rule 22 is the default and the narrative spine.
- Clean, testable architecture worth reading as a portfolio sample.

## Non-goals (v1)

- Conway's Game of Life / 2D automata (planned v2 — architecture leaves room for it).
- Persistence, accounts, sharing-by-URL (may revisit).
- Mobile-first layout (desktop-first; should not break on mobile, but not optimized).

## Tech stack

- **TypeScript + Vite**, HTML `<canvas>` rendering. No UI framework.
- **Vitest** for unit tests on the pure engine.
- **GitHub Pages** via a GitHub Actions build/deploy workflow.

## Architecture

Layered, with a DOM-free core so the engine is independently testable and the modes are
thin compositions over it.

```
chaos-primer/
  index.html
  src/
    engine/          # pure, no DOM, unit-tested
      elementary.ts    # rule 0-255 <-> 8-trio table; step(row, edgeMode) -> row
      classify.ts      # history -> extinct | periodic(period) | chaotic
      compare.ts       # convergence/divergence row index between two histories
    render/
      gridRenderer.ts  # graph-paper canvas; trio-highlight + diff overlays; DPR-crisp
    ui/
      controls.ts      # rule, width, speed, play/step/reset/randomize, edge toggle
      truthTable.ts    # 8-trio table; click a cell to flip output -> rule updates live
    modes/
      explore.ts       # single board (core)
      sensitivity.ts   # two boards, flip one cell, diff overlay
      convergence.ts   # N boards, detect identical mature states
      walkthrough.ts   # scripted steps + text panels, drives the explore view
    presets.ts         # starting states transcribed from the note's figures
    state.ts           # small observable store
    main.ts            # bootstrap + mode router
    style.css          # dark chrome vars + paper-canvas vars
  tests/               # vitest on engine/*
  .github/workflows/deploy.yml
  README.md
```

### Module responsibilities

- **engine/elementary.ts** — Core types `Cell = 0 | 1`, `Row = Uint8Array`.
  - `ruleToTable(rule: number): Uint8Array` — 8-entry output lookup indexed by the
    3-bit trio value (0–7).
  - `tableToRule(table: Uint8Array): number` — inverse; powers the clickable truth table.
  - `step(row: Row, table: Uint8Array, edge: EdgeMode): Row` — one generation.
  - `EdgeMode = "book" | "wrap"`. `"book"` reproduces the note's rule for end cells
    (treat the missing neighbor as absent: use the cell + its single neighbor under the
    same trio rule). `"wrap"` is toroidal.
- **engine/classify.ts** — `classify(history: Row[]): Outcome` where
  `Outcome = {kind: "extinct"} | {kind: "periodic", period: number} | {kind: "chaotic"}`.
  All-zero row → extinct. A repeat of an earlier row within the buffer → periodic with
  the detected period. Otherwise → chaotic. Operates over a bounded recent-history window.
- **engine/compare.ts** —
  - `firstDivergence(a: Row[], b: Row[]): number | null` — first row index where two
    histories differ (for sensitivity diff).
  - `convergenceRow(a: Row[], b: Row[]): number | null` — first index from which the two
    histories are identical for the rest of the compared range (for convergence).
- **render/gridRenderer.ts** — Draws a history of rows as a graph-paper grid: white
  background, thin grid lines, black filled cells. Handles `devicePixelRatio` for crisp
  lines. Accepts overlays: a trio-highlight (3 parent cells of a hovered cell) and a
  diff set (changed cell coordinates). No app logic — pure draw from inputs.
- **ui/controls.ts** — Builds and wires the control panel; emits intent into `state`.
- **ui/truthTable.ts** — Renders the 8 trios with their current outputs; clicking an
  output toggles it and updates the rule number live (bidirectional with the rule input).
- **modes/** — Each mode wires engine + renderer + relevant UI into one experience and
  registers/unregisters cleanly when the mode router switches.
- **presets.ts** — Named starting states transcribed from the note's figures, including
  the 25-cell mutation example and its single-bit variant (box 20 flipped), the Sierpinski
  seed (single centered cell), and the extinction example.
- **state.ts** — Small observable store holding `{rule, width, startRow, edge, speed,
  running, mode}` with subscribe/notify. No framework.

## Data flow

1. UI controls mutate `state`.
2. `state` change notifies the active mode, which re-initializes the engine/renderer as
   needed (e.g. new rule rebuilds the lookup table; new width/start rebuilds row 0).
3. Run loop: `requestAnimationFrame`, throttled by `speed` → `step` current row →
   push to a capped ring-buffer history → `gridRenderer.draw(history, overlays)`.
4. The classifier reads the history window to update an outcome badge.

## The four modes (v1)

- **Explore** — Core sandbox. Rule 22 default. Editable start row (click cells), width
  and randomize controls, play/step/speed/reset, edge toggle, live 8-trio truth table.
  Hovering a generated cell highlights its 3 parent cells. Outcome badge
  (extinct/periodic/chaotic).
- **Sensitivity** — Two boards side by side from near-identical starts. User flips one
  cell on one board (the "box 20" / butterfly beat); a diff overlay marks where the two
  histories diverge, with the divergence row called out.
- **Convergence** — Several boards with different start rows under the same rule;
  `convergenceRow` flags when two mature states become identical, illustrating that the
  past is not recoverable from the present.
- **Walkthrough** — A scripted sequence of steps mirroring the note's narrative
  (trio rule → first rows → Sierpinski over ~250 rows → wider chaos → extinction →
  the single-mutation eruption). Each step is `{title, body, setup(state)}` that sets the
  rule/preset and optionally auto-runs to a target row, driving the Explore view with
  accompanying text panels.

## Error handling & limits

- Rule clamped to 0–255; non-numeric input rejected.
- Width clamped to a sane min/max; randomize respects current width.
- History stored in a capped ring buffer to bound memory on long runs.
- Render height bounded to the viewport (older rows scroll off or the run pauses at the
  bottom — decided in the plan).
- Empty/all-open start rows are valid (and a useful demo); no special-casing needed.

## Testing

- **Vitest** unit tests on `engine/*`:
  - `ruleToTable`/`tableToRule` round-trip for all 256 rules.
  - Known Rule 22 transitions on small rows, both edge modes.
  - `classify`: all-zero → extinct; checkerboard/uniform rules → periodic with correct
    period; a known chaotic Rule 22 run → chaotic.
  - `compare`: `firstDivergence` and `convergenceRow` on hand-crafted histories.
- Renderer and UI are not unit-tested in v1 (manual verification; possible light DOM
  smoke test later).

## Deployment

- `vite build` with a project-pages `base` path.
- GitHub Actions workflow builds on push to `main` and publishes to GitHub Pages.
- README: one-paragraph concept blurb, an animated GIF, local-dev instructions, link to
  the live demo.

## Aesthetic

Hybrid: a faithful **paper canvas** (white background, thin grid lines, solid black
cells — matching the note's figures) wrapped in **modern dark UI chrome** (panels,
controls, type). Driven by CSS custom properties so the two palettes stay separable.

## Open questions deferred to the plan

- Exact bit patterns for each preset (transcribed from the figures during implementation).
- Bottom-of-viewport behavior: scroll vs auto-pause.
- Speed control range and stepping granularity.
