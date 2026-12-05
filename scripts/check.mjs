// npm run check: formatting, lint, complexity, types, secrets, then the tests with their coverage floor.
// npm run check:quick leaves out the end-to-end and speed tests.
//
// Every step runs, even after one fails, so a single run lists everything to fix.

import { stepsFor } from "./check-steps.mjs";
import { runSync, setup, start } from "./setup.mjs";

const GITLEAKS_HELP =
  "gitleaks isn't installed. Install it from https://github.com/gitleaks/gitleaks#installing (on a Mac: brew install gitleaks) and try again.";

const quick = process.argv.includes("--quick");

setup();

if (runSync("gitleaks", ["version"], { stdio: "ignore" }).status !== 0) {
  console.error(GITLEAKS_HELP);
  process.exit(1);
}

function seconds(ms) {
  return `${(ms / 1000).toFixed(1)}s`;
}

function run(step) {
  const began = performance.now();
  return new Promise((resolve) => {
    const child = start(step.command, step.args, {
      ...(step.cwd ? { cwd: step.cwd } : {}),
      env: { ...process.env, ...(process.stdout.isTTY && !process.env.NO_COLOR ? { FORCE_COLOR: "1" } : {}) },
      stdio: step.live ? "inherit" : ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout?.on("data", (chunk) => (output += chunk));
    child.stderr?.on("data", (chunk) => (output += chunk));
    child.once("error", (error) => resolve({ code: 1, output: `${error.message}\n` }));
    child.once("close", (code) => resolve({ code, output }));
  }).then(({ code, output }) => {
    if (!step.live) console.log(`\n${step.name}: ${code === 0 ? "passed" : "FAILED"}\n${output.trimEnd()}`);
    return { name: step.name, passed: code === 0, ms: performance.now() - began };
  });
}

const startedAt = performance.now();
const { checks, tests } = stepsFor({ quick });

const results = await Promise.all(checks.map(run));
console.log(`\n${tests.name}\n`);
results.push(await run(tests));

const width = Math.max(...results.map((result) => result.name.length));
console.log("\nCheck summary");
for (const result of results) {
  console.log(`  ${result.name.padEnd(width)}  ${(result.passed ? "passed" : "FAILED").padEnd(6)}  ${seconds(result.ms).padStart(7)}`);
}

const failed = results.filter((result) => !result.passed);
console.log(
  failed.length === 0
    ? `\nAll ${results.length} checks passed in ${seconds(performance.now() - startedAt)}.`
    : `\nFailed: ${failed.map((result) => result.name).join(", ")}.`,
);
process.exit(failed.length === 0 ? 0 : 1);
