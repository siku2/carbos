export type Subject =
  | {
      readonly kind: "voice";
      readonly channelId: string;
      /** Null for calls in DMs and group DMs. */
      readonly channelName: string | null;
      readonly guildId: string | null;
      readonly guildName: string | null;
    }
  | {
      readonly kind: "game";
      readonly applicationId: string | null;
      readonly name: string;
    };

/** Something a user is doing right now. */
export interface Session {
  readonly userId: string;
  readonly subject: Subject;
  /** When the session says it started, if it says so. */
  readonly startedAt?: number;
}

/** Inexact times are bounds: a start at or before, an end at or after. */
export interface Time {
  readonly at: number;
  readonly exact: boolean;
}

export interface Entry {
  readonly id: string;
  readonly userId: string;
  readonly subject: Subject;
  readonly start: Time;
  /** Null while the session is open. */
  readonly end: Time | null;
}

export interface Snapshot {
  readonly version: 1;
  /** The last time the sessions were known. */
  readonly observedAt: number | null;
  readonly entries: readonly Entry[];
}

export interface Options {
  /** A session that comes back this soon after it ended continues its entry. */
  readonly grace: number;
  /** Closed entries are dropped this long after they ended. */
  readonly retention: number;
}

export function sessionKey(userId: string, subject: Subject): string {
  return subject.kind === "voice"
    ? `${userId}:voice:${subject.channelId}`
    : `${userId}:game:${subject.applicationId ?? subject.name}`;
}

export function isSnapshot(value: unknown): value is Snapshot {
  return (
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    value.version === 1 &&
    "entries" in value &&
    Array.isArray(value.entries)
  );
}

export class ActivityLog {
  readonly #options: Options;
  #observedAt: number | null;
  #entries: readonly Entry[];

  constructor(options: Options, snapshot?: Snapshot) {
    this.#options = options;
    this.#observedAt = snapshot?.observedAt ?? null;
    this.#entries = snapshot?.entries ?? [];
  }

  /** In the order they opened. Replaced, not changed, on every update. */
  get entries(): readonly Entry[] {
    return this.#entries;
  }

  /**
   * Updates the entries from all sessions active at `now`. After a gap, such
   * as a restart or a lost connection, pass `resumed`: anything that changed
   * in the gap gets inexact times. Returns whether the entries changed.
   */
  observe(
    now: number,
    sessions: Iterable<Session>,
    { resumed }: { resumed: boolean },
  ): boolean {
    const gapStart = resumed ? (this.#observedAt ?? now) : now;
    this.#observedAt = now;

    const active = new Map<string, Session>();
    for (const session of sessions) {
      active.set(sessionKey(session.userId, session.subject), session);
    }

    let changed = false;
    const latest = new Map<string, number>();
    const entries = this.#entries.map((entry, index) => {
      const key = sessionKey(entry.userId, entry.subject);
      latest.set(key, index);
      if (entry.end !== null) return entry;
      const session = active.get(key);
      if (session === undefined) {
        changed = true;
        return { ...entry, end: { at: gapStart, exact: !resumed } };
      }
      active.delete(key);
      if (sameSubject(entry.subject, session.subject)) return entry;
      changed = true;
      return { ...entry, subject: session.subject };
    });

    for (const [key, session] of active) {
      changed = true;
      const index = latest.get(key);
      const previous = index === undefined ? undefined : entries[index];
      if (
        index !== undefined &&
        previous?.end != null &&
        now - previous.end.at <= this.#options.grace
      ) {
        entries[index] = { ...previous, subject: session.subject, end: null };
        continue;
      }
      const start: Time =
        session.startedAt !== undefined
          ? { at: Math.min(session.startedAt, now), exact: true }
          : { at: now, exact: !resumed };
      entries.push({
        id: `${key}:${start.at}`,
        userId: session.userId,
        subject: session.subject,
        start,
        end: null,
      });
    }

    const cutoff = now - this.#options.retention;
    const kept = entries.filter(
      (entry) => entry.end === null || entry.end.at >= cutoff,
    );
    if (kept.length !== entries.length) changed = true;

    if (changed) this.#entries = kept;
    return changed;
  }

  toJSON(): Snapshot {
    return { version: 1, observedAt: this.#observedAt, entries: this.#entries };
  }
}

function sameSubject(a: Subject, b: Subject): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
