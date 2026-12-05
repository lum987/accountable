// PreToolUse hook: blocks edits to .env files. The agent may not change secrets.
// .env.example is allowed, because it holds no secrets.

import path from "node:path";

const input = JSON.parse(
  await new Promise((resolve) => {
    let text = "";
    process.stdin.on("data", (chunk) => (text += chunk));
    process.stdin.on("end", () => resolve(text));
  }),
);

const file = input.tool_input?.file_path ?? input.tool_input?.notebook_path ?? "";
const name = path.basename(file);

if (name === ".env" || (name.startsWith(".env.") && name !== ".env.example")) {
  console.error(`Blocked: ${name} holds secrets, so the agent doesn't edit it. Ask the user to change it.`);
  process.exit(2);
}
