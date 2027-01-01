import { subscribeDefinitions } from "./definitionsState";


export type DefinitionsStatus = "idle" | "loading" | "ready" | "error";

export interface DefinitionsLoaderState {
  status: DefinitionsStatus;
  error: Error | null;
}

let state: DefinitionsLoaderState = { status: "idle", error: null };
const listeners = new Set<() => void>();

export function setDefinitionsStatus(next: DefinitionsLoaderState): void {
  state = next;
  for (const fn of listeners) fn();
}

export function getDefinitionsLoaderState(): DefinitionsLoaderState {
  return state;
}

export function subscribeDefinitionsLoader(fn: () => void): () => void {
  listeners.add(fn);
  const off = subscribeDefinitions(fn);
  return () => {
    listeners.delete(fn);
    off();
  };
}
