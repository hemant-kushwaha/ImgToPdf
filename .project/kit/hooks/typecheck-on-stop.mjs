#!/usr/bin/env node
// Stop hook: Claude may not end its turn while TypeScript errors exist.
// Exit 0 lets the turn end. Exit 2 sends stderr back to Claude as the reason to keep working.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const run = (cmd) =>
  execSync(cmd, { cwd: root, encoding: "utf8", stdio: "pipe" });

// A new project has no package.json yet, or no typecheck script. Do nothing until it has one.
try {
  const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  if (!pkg.scripts?.typecheck) process.exit(0);
} catch {
  process.exit(0);
}

// Skip the check when no TypeScript file has changed since the last commit.
let changed = "";
try {
  changed = run("git status --porcelain");
} catch {
  process.exit(0); // not a git repo: do not block
}
if (!/\.(ts|tsx|mts|cts)$/m.test(changed)) process.exit(0);

try {
  run("npm run typecheck");
} catch (err) {
  const output = `${err.stdout ?? ""}${err.stderr ?? ""}`;
  const errors = output.split("\n").filter((line) => line.includes("error TS"));
  console.error(
    [
      "Typecheck failed. Fix these errors before you finish:",
      ...errors.slice(0, 20),
    ].join("\n"),
  );
  process.exit(2);
}
