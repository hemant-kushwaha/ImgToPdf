#!/usr/bin/env node
// PreToolUse hook: block edits to protected files and a short list of destructive commands.
// Exit 0 = no objection (normal permission checks still run). Exit 2 = block; stderr goes to Claude.
let input = "";
for await (const chunk of process.stdin) input += chunk;
const { tool_name: tool, tool_input: args = {} } = JSON.parse(input);

// Files Claude must not write directly. Each entry: [pattern, what to do instead].
const PROTECTED_FILES = [
  [
    /(^|\/)package-lock\.json$/,
    "Change dependencies with npm, after asking the user.",
  ],
  [
    /(^|\/)\.github\/workflows\//,
    "CI files are edited by a person. Describe the change you want.",
  ],
];

// Commands Claude must not run. Each entry: [pattern, what to do instead].
const BLOCKED_COMMANDS = [
  [
    /\bgit\s+push\b.*(\s--force(?!-with-lease)|\s-f\b)/,
    "Never force-push. Ask the user, or use --force-with-lease on your own branch.",
  ],
  [
    /\bgit\s+reset\s+--hard\b/,
    "This discards uncommitted work. Ask the user first.",
  ],
  [
    /\bgit\s+clean\s+-[a-z]*f/,
    "This deletes untracked files. Ask the user first.",
  ],
  [
    /\bgit\s+commit\b.*--no-verify\b/,
    "Do not skip commit checks. Fix what they report.",
  ],
  [
    /\brm\s+-[a-z]*r[a-z]*\s+(?!(\.\/)?(node_modules|\.next|dist|coverage)\b)/,
    "Recursive delete is limited to node_modules, .next, dist and coverage.",
  ],
  [
    /\b(dropDatabase|deleteMany\(\s*\{\s*\}\s*\))/,
    "Do not wipe data from a script. Ask the user.",
  ],
];

function block(reason) {
  console.error(`Blocked by .claude/hooks/guard.mjs: ${reason}`);
  process.exit(2);
}

if (tool === "Edit" || tool === "Write") {
  const file = String(args.file_path ?? "").replaceAll("\\", "/");
  for (const [pattern, advice] of PROTECTED_FILES) {
    if (pattern.test(file)) block(`${file} is protected. ${advice}`);
  }
}

if (tool === "Bash") {
  const command = String(args.command ?? "");
  for (const [pattern, advice] of BLOCKED_COMMANDS) {
    if (pattern.test(command)) block(advice);
  }
  // A shell redirect into a protected file gets past the Edit check, so look for it here.
  for (const [pattern, advice] of PROTECTED_FILES) {
    const target = command.match(/>>?\s*([^\s;&|]+)/)?.[1] ?? "";
    if (pattern.test(target)) block(`${target} is protected. ${advice}`);
  }
}
