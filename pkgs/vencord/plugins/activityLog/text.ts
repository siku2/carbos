import type { Entry } from "./log.ts";

export interface Line {
  readonly verb: string;
  readonly what: string;
  /** The server of a voice channel. */
  readonly where: string | null;
  readonly range: string;
  readonly duration: string;
}

/** Rounded down to minutes, with the two largest units. */
export function formatDuration(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "<1m";
  const days = Math.floor(minutes / 1_440);
  const hours = Math.floor((minutes % 1_440) / 60);
  const rest = minutes % 60;
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
  return `${rest}m`;
}

/** `clock` formats a point in time for display. */
export function describe(
  entry: Entry,
  now: number,
  clock: (at: number) => string,
): Line {
  const { subject, start, end } = entry;
  const open = end === null;
  const [verb, what, where] =
    subject.kind === "voice"
      ? [
          open ? "is in" : "was in",
          subject.channelName ?? "a call",
          subject.guildName,
        ]
      : [open ? "is playing" : "played", subject.name, null];

  const from = start.exact ? clock(start.at) : `before ${clock(start.at)}`;
  const until =
    end === null ? null : end.exact ? clock(end.at) : `after ${clock(end.at)}`;
  const length = formatDuration((end?.at ?? now) - start.at);
  // Inexact times only ever hide time, so the length is a lower bound.
  const bounded = start.exact && (end?.exact ?? true);
  return {
    verb,
    what,
    where,
    range: until === null ? `since ${from}` : `${from} to ${until}`,
    duration: bounded ? length : `${length}+`,
  };
}
