import type { Entry } from "./log.ts";

export type Kind = "all" | "voice" | "game";

export interface Filter {
  readonly kind: Kind;
  /** Empty means everyone. */
  readonly users: ReadonlySet<string>;
}

export const everything: Filter = { kind: "all", users: new Set() };

export function matches(entry: Entry, filter: Filter): boolean {
  if (filter.kind !== "all" && entry.subject.kind !== filter.kind) return false;
  return filter.users.size === 0 || filter.users.has(entry.userId);
}

export interface Day {
  readonly key: string;
  readonly entries: readonly Entry[];
}

/** Newest first, grouped by the day `dayOf` gives each start. */
export function byDay(
  entries: readonly Entry[],
  dayOf: (at: number) => string,
): Day[] {
  const days = new Map<string, Entry[]>();
  for (const entry of [...entries].sort((a, b) => b.start.at - a.start.at)) {
    const key = dayOf(entry.start.at);
    const day = days.get(key);
    if (day === undefined) days.set(key, [entry]);
    else day.push(entry);
  }
  return [...days].map(([key, entries]) => ({ key, entries }));
}

/** Everyone in the log, most recently active first. */
export function people(entries: readonly Entry[]): string[] {
  const latest = new Map<string, number>();
  for (const entry of entries) {
    const at = entry.end === null ? Number.POSITIVE_INFINITY : entry.end.at;
    latest.set(entry.userId, Math.max(at, latest.get(entry.userId) ?? 0));
  }
  return [...latest].sort((a, b) => b[1] - a[1]).map(([userId]) => userId);
}
