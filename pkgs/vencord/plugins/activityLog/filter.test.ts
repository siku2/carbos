import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { byDay, everything, matches, people } from "./filter.ts";
import type { Entry, Subject } from "./log.ts";

const voice: Subject = {
  kind: "voice",
  channelId: "c",
  channelName: "general",
  guildId: null,
  guildName: null,
};
const game: Subject = { kind: "game", applicationId: null, name: "Game" };

function entry(
  userId: string,
  subject: Subject,
  start: number,
  end: number | null,
): Entry {
  return {
    id: `${userId}:${start}`,
    userId,
    subject,
    start: { at: start, exact: true },
    end: end === null ? null : { at: end, exact: true },
  };
}

describe("matches", () => {
  const a = entry("a", voice, 0, 1);
  const b = entry("b", game, 0, 1);

  it("lets everything through by default", () => {
    assert.ok(matches(a, everything) && matches(b, everything));
  });

  it("filters by kind and user", () => {
    assert.equal(matches(a, { ...everything, kind: "game" }), false);
    assert.equal(matches(b, { ...everything, kind: "game" }), true);
    const onlyA = { kind: "all", users: new Set(["a"]) } as const;
    assert.equal(matches(a, onlyA), true);
    assert.equal(matches(b, onlyA), false);
  });
});

describe("byDay", () => {
  it("groups by start day, newest first", () => {
    const days = byDay(
      [
        entry("a", voice, 1, 2),
        entry("b", game, 25, 26),
        entry("c", game, 3, 4),
      ],
      (at) => String(Math.floor(at / 24)),
    );
    assert.deepEqual(
      days.map(({ key, entries }) => [
        key,
        entries.map(({ userId }) => userId),
      ]),
      [
        ["1", ["b"]],
        ["0", ["c", "a"]],
      ],
    );
  });
});

describe("people", () => {
  it("puts open entries first, then the latest end", () => {
    assert.deepEqual(
      people([
        entry("a", voice, 0, 10),
        entry("b", game, 0, 20),
        entry("c", game, 0, null),
        entry("a", game, 0, 5),
      ]),
      ["c", "b", "a"],
    );
  });
});
