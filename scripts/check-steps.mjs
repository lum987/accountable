// What npm run check runs. The steps in `checks` don't use the network or each
// other's files, so they run side by side. The tests come last, on their own.

import path from "node:path";

import { ROOT } from "./setup.mjs";

const node = process.execPath;
const bin = (...parts) => path.join(ROOT, "node_modules", ...parts);
const ruff = (...args) => ({ command: "uv", args: ["run", "--no-sync", "ruff", ...args] });
const gitleaks = (...args) => ({ command: "gitleaks", args: [...args, "--no-banner", "--redact", "--verbose"] });

/** Each is { name, command, args, cwd? }. A step fails if its command exits with anything but 0. */
export const checks = [
  { name: "Frontend format (Prettier)", command: node, args: [bin("prettier", "bin", "prettier.cjs"), "--check", "frontend"] },
  {
    name: "Frontend lint (ESLint, complexity 15)",
    command: node,
    // A warning is a finding too, so none are allowed.
    args: [bin("eslint", "bin", "eslint.js"), "--max-warnings", "0", "."],
    cwd: path.join(ROOT, "frontend"),
  },
  { name: "Frontend types (tsc)", command: node, args: [bin("typescript", "bin", "tsc"), "--noEmit", "-p", "frontend"] },
  { name: "Backend format (ruff format)", ...ruff("format", "--check", "backend") },
  { name: "Backend lint (ruff check, complexity 15)", ...ruff("check", "backend") },
  { name: "Backend types (ty)", command: "uv", args: ["run", "--no-sync", "ty", "check"] },
  { name: "Secrets in files (gitleaks)", ...gitleaks("dir", ".") },
  { name: "Secrets in history (gitleaks)", ...gitleaks("git", ".") },
];

/** The unit tests with their coverage floor, and the browser tests too unless this is the quick check. */
export function testStep(quick) {
  return {
    name: quick ? "Unit tests, 80% coverage" : "All tests, 80% unit test coverage",
    command: node,
    args: [path.join(ROOT, "scripts", "test.mjs"), "--coverage", ...(quick ? ["--unit"] : [])],
    live: true,
  };
}

export function stepsFor({ quick }) {
  return { checks, tests: testStep(quick) };
}
