#!/usr/bin/env node
// Reads the repository (read-only, no model, no network) and writes .project/scan.json.
// Used by the existing-project kit (/adopt). It runs git and reads package.json files; it changes nothing else.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const git = (...args) => { try { return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
const readJson = (p) => { try { return JSON.parse(readFileSync(p, "utf8")); } catch { return null; } };

// ---- files: tracked files if this is a git repo (respects .gitignore), else a bounded walk
let files = git("ls-files")?.split("\n").filter(Boolean);
if (!files?.length) {
  files = [];
  const skip = new Set(["node_modules", ".git", ".next", "dist", "build", "coverage", ".turbo"]);
  const walk = (dir, depth) => {
    if (depth > 6 || files.length > 20000) return;
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue;
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) walk(full, depth + 1); else files.push(relative(root, full));
    }
  };
  walk(root, 0);
}

const ext = {};
for (const f of files) { const e = (f.match(/\.([A-Za-z0-9]+)$/)?.[1] ?? "(none)").toLowerCase(); ext[e] = (ext[e] ?? 0) + 1; }
const topDirs = [...new Set(files.filter((f) => f.includes("/")).map((f) => f.split("/")[0]))].sort();

// ---- packages
const pkgFiles = files.filter((f) => /(^|\/)package\.json$/.test(f) && f.split("/").length <= 4);
const has = (deps, names) => names.filter((n) => deps[n] !== undefined);
const packages = pkgFiles.map((f) => {
  const pkg = readJson(join(root, f)) ?? {};
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  return {
    dir: dirname(f) === "." ? "." : dirname(f),
    name: pkg.name ?? null,
    scripts: pkg.scripts ?? {},
    workspaces: pkg.workspaces ?? null,
    frameworks: has(deps, ["next", "react", "vue", "svelte", "@angular/core", "express", "fastify", "koa", "@nestjs/core", "vite", "react-native", "expo"]),
    tests: has(deps, ["vitest", "jest", "mocha", "@playwright/test", "cypress", "supertest", "@testing-library/react", "mongodb-memory-server"]),
    lint: has(deps, ["eslint", "prettier", "@biomejs/biome"]),
    db: has(deps, ["mongoose", "mongodb", "prisma", "@prisma/client", "pg", "mysql2", "typeorm", "sequelize", "redis", "ioredis"]),
    validation: has(deps, ["zod", "joi", "yup", "ajv"]),
    typescript: deps.typescript !== undefined,
  };
});
const union = (key) => [...new Set(packages.flatMap((p) => p[key]))];
const rootPkg = packages.find((p) => p.dir === ".") ?? null;

const manager = existsSync(join(root, "pnpm-lock.yaml")) ? "pnpm" : existsSync(join(root, "yarn.lock")) ? "yarn" : existsSync(join(root, "bun.lockb")) ? "bun" : "npm";
const lockfiles = files.filter((f) => /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb)$/.test(f));
const run = (dir, script) => (dir === "." ? `${manager} run ${script}` : `${manager} --prefix ${dir} run ${script}`);

// ---- check commands and the permission rules they justify. Only read-only-ish scripts become allow rules.
const SAFE = ["check", "lint", "typecheck", "type-check", "test", "ci", "verify"];
const checkCandidates = [];
const allowRules = [];
for (const p of packages) {
  for (const script of SAFE) {
    if (!p.scripts[script]) continue;
    checkCandidates.push({ package: p.dir, script, command: script === "test" ? (p.dir === "." ? `${manager} test` : `${manager} --prefix ${p.dir} test`) : run(p.dir, script), runs: p.scripts[script] });
    if (script === "test") allowRules.push(p.dir === "." ? `Bash(${manager} test)` : `Bash(${manager} --prefix ${p.dir} test *)`);
    else allowRules.push(`Bash(${run(p.dir, script)})`);
  }
}

// ---- Claude files that existed BEFORE the kit was added: read them from the commit before the kit commit, if there is one
const kitCommit = git("log", "--diff-filter=A", "--format=%H", "--", ".project/state.json")?.split("\n").filter(Boolean).at(-1) ?? null;
const baseline = (kitCommit && git("ls-tree", "-r", "--name-only", `${kitCommit}^`)?.split("\n").filter(Boolean)) || files;
const claude = {
  claudeMd: baseline.filter((f) => /(^|\/)CLAUDE\.md$/.test(f)),
  agentsMd: baseline.filter((f) => /(^|\/)AGENTS\.md$/.test(f)),
  claudeDir: [...new Set(baseline.filter((f) => f.startsWith(".claude/")).map((f) => f.split("/")[1]))],
  settings: baseline.includes(".claude/settings.json"),
  mcpJson: baseline.includes(".mcp.json"),
};

const envTracked = files.filter((f) => /(^|\/)\.env(\.[^/]*)?$/.test(f) && !/\.(example|sample|template)$/.test(f));
const ci = files.filter((f) => f.startsWith(".github/workflows/"));
// The kit changes its own files while it runs, so they do not count as "uncommitted work".
const dirty = git("status", "--porcelain")?.split("\n").filter((l) => l && !/^\s*[MADRCU?!]+\s+"?(\.project\/|\.claude\/|docs\/CODEBASE\.md|CLAUDE\.md)/.test(l)).join("\n") || "";
const branch = git("branch", "--show-current");

const warnings = [];
if (!packages.length) warnings.push("No package.json found. The kit is written for JavaScript and TypeScript projects.");
if (!checkCandidates.some((c) => c.script === "test")) warnings.push("No test script found. Claude cannot prove its changes work without one.");
if (!checkCandidates.some((c) => ["lint", "typecheck", "type-check", "check"].includes(c.script))) warnings.push("No lint, typecheck or check script found.");
if (!lockfiles.length && packages.length) warnings.push("No lockfile is committed.");
if (envTracked.length) warnings.push(`Environment files are tracked by git: ${envTracked.join(", ")}`);
if (!files.includes(".gitignore")) warnings.push("No .gitignore.");
if (dirty) warnings.push("The working tree has uncommitted changes.");
if (!git("remote")) warnings.push("No git remote is set (pull request steps will not work).");
if (files.length > 3000) warnings.push(`Large repository: ${files.length} tracked files. Reading it all costs tokens; use subagents and rules with paths.`);

const scan = {
  scannedAt: new Date().toISOString(),
  root,
  git: { repo: git("rev-parse", "--is-inside-work-tree") === "true", branch, dirty: Boolean(dirty), remote: git("remote", "-v")?.split("\n")[0] ?? null, commits: Number(git("rev-list", "--count", "HEAD") ?? 0) },
  files: { count: files.length, byExtension: Object.fromEntries(Object.entries(ext).sort((a, b) => b[1] - a[1]).slice(0, 8)), topDirs },
  packageManager: manager,
  packages,
  frameworks: union("frameworks"),
  tests: union("tests"),
  lint: union("lint"),
  db: Object.fromEntries(union("db").map((d) => [d.replace(/[^a-z0-9]/gi, ""), true])),
  dbNames: union("db"),
  validation: union("validation"),
  typescript: packages.some((p) => p.typescript),
  ui: union("frameworks").some((f) => ["react", "next", "vue", "svelte", "@angular/core", "react-native", "expo"].includes(f)),
  monorepo: packages.length > 1 || Boolean(rootPkg?.workspaces),
  checkCandidates,
  allowRules,
  claude,
  ci,
  envTracked,
  readme: files.find((f) => /^readme(\.md)?$/i.test(f)) ?? null,
  warnings,
};

mkdirSync(join(root, ".project"), { recursive: true });
writeFileSync(join(root, ".project", "scan.json"), `${JSON.stringify(scan, null, 2)}\n`);

console.log(`Scanned ${files.length} files on branch ${branch ?? "(none)"}.`);
console.log(`Packages: ${packages.map((p) => p.dir).join(", ") || "none"} (${manager}${scan.typescript ? ", TypeScript" : ""}${scan.monorepo ? ", several packages" : ""})`);
console.log(`Frameworks: ${scan.frameworks.join(", ") || "none detected"}. Tests: ${scan.tests.join(", ") || "none"}. Database: ${scan.dbNames.join(", ") || "none"}.`);
console.log(`Check commands: ${checkCandidates.map((c) => c.command).join(" | ") || "none found"}`);
console.log(`Claude files already here: ${[...claude.claudeMd, ...claude.agentsMd, ...(claude.claudeDir.length ? [".claude/"] : []), ...(claude.mcpJson ? [".mcp.json"] : [])].join(", ") || "none"}`);
for (const w of warnings) console.log(`Warning: ${w}`);
