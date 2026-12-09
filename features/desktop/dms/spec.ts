// Prints what the settings builder needs from the DMS sources: the persisted
// settings with their defaults, the settings version and the built-in bar
// widgets. Fails if DMS moved any of them.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

interface SpecEntry {
  readonly def: unknown;
  readonly persist?: boolean;
}

const dms = process.argv[2];
if (dms === undefined)
  throw new Error("usage: spec.ts <dms quickshell directory>");

const read = (path: string): string => readFileSync(join(dms, path), "utf8");

function find(source: string, pattern: RegExp, what: string): string {
  const match = pattern.exec(source)?.[1];
  if (match === undefined) throw new Error(`DMS sources: no ${what} found`);
  return match;
}

function group(match: RegExpMatchArray, index: number): string {
  const value = match[index];
  if (value === undefined)
    throw new Error(`DMS sources: bad match ${match[0]}`);
  return value;
}

// Evaluates a QML JavaScript library and the libraries it imports. Its
// top-level declarations become the properties of the returned object.
function library(path: string): Record<string, unknown> {
  const source = readFileSync(path, "utf8");
  const imports = Array.from(
    source.matchAll(/^\.import "([^"]+)" as (\w+)$/gm),
    (match) => ({
      name: group(match, 2),
      value: library(join(dirname(path), group(match, 1))),
    }),
  );
  const names = Array.from(
    source.matchAll(/^(?:var|function)\s+(\w+)/gm),
    (match) => group(match, 1),
  );
  const body = `${source.replace(/^\..*$/gm, "")}\nreturn { ${names.join(", ")} };`;
  return new Function(...imports.map((i) => i.name), body)(
    ...imports.map((i) => i.value),
  );
}

const spec = library(join(dms, "Common/settings/SettingsSpec.js"))
  .SPEC as Record<string, SpecEntry>;

const defaults = Object.fromEntries(
  Object.entries(spec)
    .filter(([, entry]) => entry.persist !== false)
    .map(([key, entry]) => [key, entry.def]),
);

const configVersion = Number(
  find(
    read("Common/SettingsData.qml"),
    /settingsConfigVersion:\s*(\d+)/,
    "settings version",
  ),
);

const catalog = find(
  read("Common/BarWidgetCatalog.qml"),
  /property var widgets: \[([\s\S]*?)\n {4}\]/,
  "bar widgets",
);
const widgets = Array.from(catalog.matchAll(/"id": "(\w+)"/g), (match) =>
  group(match, 1),
);
if (widgets.length === 0) throw new Error("DMS sources: no bar widgets found");

console.log(JSON.stringify({ defaults, configVersion, widgets }));
