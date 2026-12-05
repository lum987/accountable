// Stop hook: runs `npm run check:quick` when the agent finishes a turn and sends a failure back to fix.
// It blocks once. Claude Code sets stop_hook_active on the stop that follows a block, and then
// the agent may stop, so the hook can't loop forever.

import { spawnSync } from "node:child_process";

const MAX_OUTPUT = 12000;

const input = JSON.parse(
  await new Promise((resolve) => {
    let text = "";
    process.stdin.on("data", (chunk) => (text += chunk));
    process.stdin.on("end", () => resolve(text));
  }),
);

if (input.stop_hook_active) process.exit(0);

const npm = process.platform === "win32" ? "npm.cmd" : "npm";
const result = spawnSync(npm, ["run", "check:quick"], {
  cwd: input.cwd,
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024,
  shell: process.platform === "win32",
  env: { ...process.env, NO_COLOR: "1" },
});

if (result.status === 0) process.exit(0);

const output = `${result.stdout ?? ""}${result.stderr ?? ""}${result.error?.message ?? ""}`;
const tail = output.length > MAX_OUTPUT ? `…${output.slice(-MAX_OUTPUT)}` : output;
const reason = `npm run check:quick failed. Fix what it found, then finish.\n\n${tail}`;
process.stdout.write(JSON.stringify({ decision: "block", reason }));
