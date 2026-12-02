import assert from "node:assert/strict";
import { it, describe as suite } from "node:test";
import type { Entry } from "./log.ts";
import { describe, formatDuration } from "./text.ts";

const minute = 60_000;
const clock = (at: number) => `t${at / minute}`;

const channel = {
  kind: "voice",
  channelId: "abc",
  channelName: "general",
  guildId: "g",
  guildName: "dev",
} as const;

const voice: Entry = {
  id: "a:voice:abc:0",
  userId: "a",
  subject: channel,
  start: { at: 10 * minute, exact: true },
  end: null,
};

suite("formatDuration", () => {
  it("rounds down to minutes", () => {
    assert.equal(formatDuration(59_999), "<1m");
    assert.equal(formatDuration(5 * minute + 59_999), "5m");
  });

  it("shows the two largest units", () => {
    assert.equal(formatDuration(60 * minute), "1h");
    assert.equal(formatDuration(125 * minute), "2h 5m");
    assert.equal(formatDuration(1_500 * minute), "1d 1h");
    assert.equal(formatDuration(2_880 * minute), "2d");
  });
});

suite("describe", () => {
  it("describes an open voice entry", () => {
    assert.deepEqual(describe(voice, 15 * minute, clock), {
      verb: "is in",
      what: "general",
      where: "dev",
      range: "since t10",
      duration: "5m",
    });
  });

  it("describes a closed game entry", () => {
    const game: Entry = {
      ...voice,
      subject: { kind: "game", applicationId: null, name: "Game" },
      end: { at: 70 * minute, exact: true },
    };
    assert.deepEqual(describe(game, 99 * minute, clock), {
      verb: "played",
      what: "Game",
      where: null,
      range: "t10 to t70",
      duration: "1h",
    });
  });

  it("marks inexact times as bounds", () => {
    const entry: Entry = {
      ...voice,
      start: { at: 10 * minute, exact: false },
      end: { at: 20 * minute, exact: false },
    };
    const closed = describe(entry, 99 * minute, clock);
    assert.equal(closed.range, "before t10 to after t20");
    assert.equal(closed.duration, "10m+");
    const open = describe({ ...entry, end: null }, 12 * minute, clock);
    assert.equal(open.range, "since before t10");
    assert.equal(open.duration, "2m+");
  });

  it("names calls outside servers", () => {
    const call: Entry = {
      ...voice,
      subject: { ...channel, channelName: null, guildName: null },
    };
    const line = describe(call, 15 * minute, clock);
    assert.equal(line.what, "a call");
    assert.equal(line.where, null);
  });
});
