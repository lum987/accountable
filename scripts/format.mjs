// npm run format: fixes the formatting of the frontend and the backend.

import path from "node:path";

import { ROOT, runSync, setup } from "./setup.mjs";

setup();

const prettier = path.join(ROOT, "node_modules", "prettier", "bin", "prettier.cjs");
const steps = [
  [process.execPath, [prettier, "--write", "frontend"]],
  ["uv", ["run", "--no-sync", "ruff", "format", "backend"]],
];

for (const [command, args] of steps) {
  const { status } = runSync(command, args);
  if (status !== 0) process.exit(status ?? 1);
}
