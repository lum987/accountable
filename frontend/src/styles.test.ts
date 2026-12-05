import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// Reads the tokens straight from the stylesheet, so the spec's contrast pairs are checked against what ships.
const CSS = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "styles.css"), "utf8");

function declarations(block: string): Record<string, string> {
  const found: Record<string, string> = {};
  for (const [, name, value] of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) found[name] = value.trim();
  return found;
}

/** The block's own declarations, without any nested blocks such as @keyframes. */
function block(selector: string): string {
  const start = CSS.indexOf(selector);
  if (start === -1) throw new Error(`No block for ${selector}`);
  let own = "";
  let depth = 0;
  for (const char of CSS.slice(CSS.indexOf("{", start))) {
    depth += char === "{" ? 1 : char === "}" ? -1 : 0;
    if (depth === 0) return own;
    if (depth === 1 && char !== "{" && char !== "}") own += char;
  }
  throw new Error(`Unclosed block for ${selector}`);
}

const LIGHT = declarations(block("@theme {"));
const DARK = { ...LIGHT, ...declarations(block('[data-theme="dark"] {')) };
const MODES = { light: LIGHT, dark: DARK } as const;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

function color(tokens: Record<string, string>, name: string): string {
  const value = tokens[`color-${name}`];
  if (!value?.startsWith("#")) throw new Error(`Token --color-${name} isn't a hex color`);
  return value;
}

// Text pairs from the spec's color tokens. Each is checked in both modes.
const TEXT_PAIRS: [text: string, background: string][] = [
  ["ink", "panel"],
  ["ink", "page"],
  ["muted", "panel"],
  ["muted", "page"],
  ["sea-green-text", "panel"],
  ["marigold-text", "panel"],
  ["alert-text", "panel"],
  ["ink", "late-tint"],
  ["won-ink", "won"],
  ["midnight", "sea-green"],
  ["midnight", "marigold"],
  ["midnight", "coral"],
  ["on-fill", "chip-info"],
  ["on-fill", "chip-alert"],
];

// The focus ring needs 3:1 against wherever it sits.
const RING_PAIRS: [ring: string, background: string][] = [
  ["cerulean", "panel"],
  ["cerulean", "page"],
];

describe("color tokens", () => {
  for (const [mode, tokens] of Object.entries(MODES)) {
    describe(`${mode} mode`, () => {
      it.each(TEXT_PAIRS)("%s text on %s is at least 4.5:1", (text, background) => {
        const contrast = ratio(color(tokens, text), color(tokens, background));
        expect(contrast, `${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
      });

      it.each(RING_PAIRS)("%s focus ring on %s is at least 3:1", (ring, background) => {
        const contrast = ratio(color(tokens, ring), color(tokens, background));
        expect(contrast, `${ring} on ${background}`).toBeGreaterThanOrEqual(3);
      });
    });
  }

  it("keeps Sea Mist and the brand fills the same in both modes", () => {
    for (const name of ["sea-mist", "sea-green", "marigold", "coral", "cerulean", "raspberry", "on-fill"]) {
      expect(DARK[`color-${name}`]).toBe(LIGHT[`color-${name}`]);
    }
  });
});
