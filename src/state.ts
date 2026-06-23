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

type Listener = (state: AppState, prev: AppState) => void;

export class Store {
  private state: AppState;
  private listeners = new Set<Listener>();

  constructor(initial: AppState) {
    this.state = initial;
  }

  get(): Readonly<AppState> {
    return this.state;
  }

  set(patch: Partial<AppState>): void {
    const prev = this.state;
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l(this.state, prev);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
