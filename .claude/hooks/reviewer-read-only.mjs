// PreToolUse hook for the reviewer agent: lets only read-only Bash commands through.
// Allowed: git diff/log/show/status/blame/rev-parse/ls-files/merge-base/grep,
// `git branch` for listing, plus grep and ls. Anything else, and any shell syntax
// that chains, redirects or substitutes, is blocked.

const READ_ONLY_GIT = new Set([
  "diff",
  "log",
  "show",
  "status",
  "blame",
  "rev-parse",
  "ls-files",
  "merge-base",
  "grep",
]);
const BRANCH_FLAGS = new Set(["--show-current", "-a", "-r", "-v", "-vv", "--list", "--all", "--remotes"]);
// Options that write files or run other programs.
const FORBIDDEN_OPTIONS = ["--output", "--ext-diff", "--textconv", "--open-files-in-pager", "-O"];

function block(reason) {
  console.error(`Blocked: ${reason} The reviewer may only run read-only commands (git diff/log/show, grep, ls).`);
  process.exit(2);
}

// Splits a command into words like a shell would. Returns null if the command
// contains syntax that could chain, redirect or substitute.
function tokenize(command) {
  const words = [];
  let word = "";
  let started = false;
  let quote = null;
  for (let i = 0; i < command.length; i++) {
    const c = command[i];
    if (c === "`" || (c === "$" && command[i + 1] === "(")) return null;
    if (quote === "'") {
      if (c === "'") quote = null;
      else word += c;
    } else if (quote === '"') {
      if (c === '"') quote = null;
      else if (c === "\\" && i + 1 < command.length) word += command[++i];
      else word += c;
    } else if (c === "'" || c === '"') {
      quote = c;
      started = true;
    } else if (c === "\\" && i + 1 < command.length) {
      word += command[++i];
      started = true;
    } else if (";&|<>\n\r".includes(c)) {
      return null;
    } else if (c === " " || c === "\t") {
      if (started || word) words.push(word);
      word = "";
      started = false;
    } else {
      word += c;
      started = true;
    }
  }
  if (quote) return null;
  if (started || word) words.push(word);
  return words;
}

function isAllowed(words) {
  const [program, ...args] = words;
  if (program === "grep" || program === "ls") return true;
  if (program !== "git") return false;
  const [sub, ...rest] = args;
  if (sub === "branch") return rest.every((arg) => BRANCH_FLAGS.has(arg));
  return READ_ONLY_GIT.has(sub);
}

const input = JSON.parse(
  await new Promise((resolve) => {
    let text = "";
    process.stdin.on("data", (chunk) => (text += chunk));
    process.stdin.on("end", () => resolve(text));
  }),
);

const command = input.tool_input?.command ?? "";
const words = tokenize(command);

if (!words || words.length === 0) block(`"${command}" uses shell syntax that can chain, redirect or substitute.`);
if (!isAllowed(words)) block(`"${command}" isn't on the read-only list.`);
const forbidden = words.find((word) => FORBIDDEN_OPTIONS.some((o) => word === o || word.startsWith(`${o}=`)));
if (forbidden) block(`"${forbidden}" can write files or run programs.`);
