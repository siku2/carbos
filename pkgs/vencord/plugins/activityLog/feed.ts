import type { Entry } from "./log.ts";

const listeners = new Set<() => void>();
let current: readonly Entry[] = [];

/** Shares the entries with the page. */
export function publish(entries: readonly Entry[]): void {
  if (entries === current) return;
  current = entries;
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function entries(): readonly Entry[] {
  return current;
}
