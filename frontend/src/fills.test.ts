import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// The brand fills keep one color in both modes, so text on them needs a color that does too.
// Ink and muted ink change with the mode: Sea Mist ink on Sea Green is 1.30:1 in dark mode.
const FIXED_FILL = /\bbg-(sea-green|marigold|coral|cerulean|raspberry|chip-info|chip-alert)\b/;
const FIXED_TEXT = /\btext-(midnight|on-fill|white)\b/;
const STRINGS = /"[^"\n]*"|'[^'\n]*'|`[^`]*`/g;

const SRC = path.dirname(fileURLToPath(import.meta.url));
const SOURCES = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter(
  (file) => file.endsWith(".tsx") && !file.includes(".test."),
);

describe("text on brand fills", () => {
  it.each(SOURCES)("%s gives every brand fill a text color that is the same in both modes", (file) => {
    const code = readFileSync(path.join(SRC, file), "utf8");
    const missing = (code.match(STRINGS) ?? []).filter((text) => FIXED_FILL.test(text) && !FIXED_TEXT.test(text));
    expect(missing).toEqual([]);
  });
});
