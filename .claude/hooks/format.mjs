// PostToolUse hook: format the file Claude just edited with the project's Prettier.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const file = JSON.parse(input).tool_input?.file_path;

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const prettier = join(root, "node_modules", ".bin", "prettier");

if (
  file &&
  existsSync(prettier) &&
  /\.(ts|tsx|js|jsx|mjs|json|css|md)$/.test(file)
) {
  try {
    execFileSync(prettier, ["--write", file], { cwd: root, stdio: "ignore" });
  } catch {
    // A formatting failure must never block Claude.
  }
}
