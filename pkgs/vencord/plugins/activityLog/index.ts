import * as DataStore from "@api/DataStore";
import { Logger } from "@utils/Logger";
import definePlugin from "@utils/types";
import { UserStore } from "@webpack/common";
import { sessions, sources } from "./discord.ts";
import { ActivityLog, type Entry, isSnapshot } from "./log.ts";

const logger = new Logger("ActivityLog");

const storageKey = "ActivityLog_log";
const options = { grace: 60_000, retention: 7 * 24 * 3_600_000 };
// Store changes come in bursts. This also lets every store take in a
// CONNECTION_OPEN before the sessions are read.
const batchInterval = 250;
// How often the log saves that it is still watching. It bounds how wrong an
// end time can be after Discord quits.
const heartbeatInterval = 60_000;

let running = false;
let log: ActivityLog | undefined;
let connected = false;
// The next observation follows a gap in what Discord told us.
let resumed = true;
let batch: ReturnType<typeof setTimeout> | undefined;
let heartbeat: ReturnType<typeof setInterval> | undefined;

/** Saves when the entries change, or always when `force` is set. */
function observe(force = false): void {
  if (log === undefined || !connected) return;
  let changed: boolean;
  try {
    changed = log.observe(Date.now(), sessions(), { resumed });
    resumed = false;
  } catch (error) {
    logger.error("Could not read the sessions", error);
    return;
  }
  if (changed || force) save();
}

function schedule(): void {
  batch ??= setTimeout(() => {
    batch = undefined;
    observe();
  }, batchInterval);
}

function save(): void {
  if (log === undefined) return;
  DataStore.set(storageKey, log.toJSON()).catch((error: unknown) => {
    logger.error("Could not save the log", error);
  });
}

async function load(): Promise<ActivityLog> {
  const stored: unknown = await DataStore.get(storageKey);
  if (stored === undefined || isSnapshot(stored)) {
    return new ActivityLog(options, stored);
  }
  logger.warn("Ignoring a saved log in an unknown format", stored);
  return new ActivityLog(options);
}

function disconnect(): void {
  connected = false;
  resumed = true;
}

function connect(): void {
  connected = true;
  resumed = true;
  schedule();
}

export default definePlugin({
  name: "ActivityLog",
  description:
    "Logs when you and your friends are in voice channels and playing games.",
  authors: [{ name: "siku2", id: 0n }],

  flux: {
    CONNECTION_OPEN: connect,
    RESUMED: connect,
    CONNECTION_CLOSED: disconnect,
  },

  /** The current entries, for the panel and the console. */
  entries(): readonly Entry[] {
    return log?.entries ?? [];
  },

  start() {
    running = true;
    connected = UserStore.getCurrentUser() != null;
    resumed = true;
    load().then(
      (loaded) => {
        if (!running) return;
        log = loaded;
        for (const source of sources()) source.addChangeListener(schedule);
        heartbeat = setInterval(() => observe(true), heartbeatInterval);
        schedule();
      },
      (error: unknown) => {
        logger.error("Could not load the log", error);
      },
    );
  },

  stop() {
    running = false;
    for (const source of sources()) source.removeChangeListener(schedule);
    clearInterval(heartbeat);
    clearTimeout(batch);
    heartbeat = undefined;
    batch = undefined;
    log = undefined;
  },
});
