import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ActivityLog, isSnapshot, type Session, type Subject } from "./log.ts";

const options = { grace: 60_000, retention: 7 * 24 * 3_600_000 };
const live = { resumed: false };
const resumed = { resumed: true };

function voice(channelId: string, channelName = channelId): Subject {
  return {
    kind: "voice",
    channelId,
    channelName,
    guildId: "guild",
    guildName: "Guild",
  };
}

const game: Subject = { kind: "game", applicationId: "app", name: "Game" };

function session(userId: string, subject: Subject, startedAt?: number) {
  const value: Session = { userId, subject };
  return startedAt === undefined ? value : { ...value, startedAt };
}

/** A log that has been watching since time 0 and saw nothing. */
function watching(): ActivityLog {
  const log = new ActivityLog(options);
  log.observe(0, [], resumed);
  return log;
}

describe("ActivityLog", () => {
  it("opens and closes one entry per session", () => {
    const log = watching();
    assert.equal(log.observe(1_000, [session("a", voice("abc"))], live), true);
    assert.equal(log.observe(2_000, [session("a", voice("abc"))], live), false);
    assert.equal(log.observe(9_000, [], live), true);
    assert.deepEqual(log.entries, [
      {
        id: "a:voice:abc:1000",
        userId: "a",
        subject: voice("abc"),
        start: { at: 1_000, exact: true },
        end: { at: 9_000, exact: true },
      },
    ]);
  });

  it("splits a channel move into two entries", () => {
    const log = watching();
    log.observe(1_000, [session("a", voice("abc"))], live);
    log.observe(5_000, [session("a", voice("def"))], live);
    assert.deepEqual(
      log.entries.map(({ subject, start, end }) => [
        subject,
        start.at,
        end?.at,
      ]),
      [
        [voice("abc"), 1_000, 5_000],
        [voice("def"), 5_000, undefined],
      ],
    );
  });

  it("continues an entry when the session comes back within the grace", () => {
    const log = watching();
    log.observe(1_000, [session("a", voice("abc"))], live);
    log.observe(2_000, [], live);
    log.observe(62_000, [session("a", voice("abc"))], live);
    assert.equal(log.entries.length, 1);
    assert.equal(log.entries[0]?.end, null);
  });

  it("opens a new entry when the session comes back after the grace", () => {
    const log = watching();
    log.observe(1_000, [session("a", voice("abc"))], live);
    log.observe(2_000, [], live);
    log.observe(62_001, [session("a", voice("abc"))], live);
    assert.equal(log.entries.length, 2);
  });

  it("uses the start time a session reports", () => {
    const log = watching();
    log.observe(10_000, [session("a", game, 4_000)], live);
    log.observe(20_000, [session("b", game, 30_000)], live);
    assert.deepEqual(
      log.entries.map(({ start }) => start),
      [
        { at: 4_000, exact: true },
        { at: 20_000, exact: true },
      ],
    );
  });

  it("gives sessions found after a gap inexact times", () => {
    const log = watching();
    log.observe(1_000, [session("a", voice("abc"))], live);
    log.observe(100_000, [session("b", voice("abc"))], resumed);
    assert.deepEqual(
      log.entries.map(({ userId, start, end }) => [userId, start, end]),
      [
        ["a", { at: 1_000, exact: true }, { at: 1_000, exact: false }],
        ["b", { at: 100_000, exact: false }, null],
      ],
    );
  });

  it("keeps an entry open over a gap if the session is still there", () => {
    const log = watching();
    log.observe(1_000, [session("a", voice("abc"))], live);
    log.observe(100_000, [session("a", voice("abc"))], resumed);
    assert.equal(log.entries.length, 1);
    assert.equal(log.entries[0]?.end, null);
  });

  it("picks up from a snapshot", () => {
    const before = watching();
    before.observe(1_000, [session("a", voice("abc"))], live);
    const snapshot: unknown = JSON.parse(JSON.stringify(before));
    assert.ok(isSnapshot(snapshot));

    const after = new ActivityLog(options, snapshot);
    after.observe(50_000, [], resumed);
    assert.deepEqual(after.entries[0]?.end, { at: 1_000, exact: false });
  });

  it("follows a renamed channel", () => {
    const log = watching();
    log.observe(1_000, [session("a", voice("abc", "old"))], live);
    assert.equal(
      log.observe(2_000, [session("a", voice("abc", "new"))], live),
      true,
    );
    assert.deepEqual(
      log.entries.map(({ subject }) => subject),
      [voice("abc", "new")],
    );
  });

  it("drops closed entries after the retention", () => {
    const log = watching();
    log.observe(1_000, [session("a", voice("abc")), session("b", game)], live);
    log.observe(2_000, [session("b", game)], live);
    const later = 2_000 + options.retention + 1;
    assert.equal(log.observe(later, [session("b", game)], live), true);
    assert.deepEqual(
      log.entries.map(({ userId }) => userId),
      ["b"],
    );
  });

  it("replaces the entries array only on change", () => {
    const log = watching();
    log.observe(1_000, [session("a", game)], live);
    const entries = log.entries;
    log.observe(2_000, [session("a", game)], live);
    assert.equal(log.entries, entries);
  });

  it("rejects foreign snapshots", () => {
    assert.equal(isSnapshot(undefined), false);
    assert.equal(isSnapshot({ version: 2, entries: [] }), false);
    assert.equal(
      isSnapshot({ version: 1, observedAt: null, entries: [] }),
      true,
    );
  });
});
