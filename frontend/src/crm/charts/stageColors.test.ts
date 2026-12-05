import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { STAGE_COLORS } from "./stageColors";

const CSS = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../styles.css"), "utf8");

describe("stage colors", () => {
  it("take every color from a token, so dark mode can change them", () => {
    for (const { fill, ink } of Object.values(STAGE_COLORS)) {
      expect(fill).toMatch(/^var\(--color-[\w-]+\)$/);
      expect(ink).toMatch(/^var\(--color-[\w-]+\)$/);
    }
  });

  it("uses Sea Mist for Won in dark mode, not Midnight, which would vanish on the dark page", () => {
    expect(STAGE_COLORS.won.fill).toBe("var(--color-won)");
    const start = CSS.indexOf('[data-theme="dark"] {');
    const dark = CSS.slice(start, CSS.indexOf("}", start));
    expect(dark).toMatch(/--color-won:\s*#cdd8db;/);
  });
});
