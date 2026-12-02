#!/usr/bin/env node
// The command the /kickoff skill drives. Every subcommand prints plain text and exits 0, or exits 1 with a reason.
//   status                         where the project is: stage, pending round, UI address, milestones
//   ui-start [--no-open] [--port N]   start the local decision page (127.0.0.1 only) and open it
//   ui-stop                        stop it
//   propose-setup                  write .project/rounds/000-setup.json from kit/catalogue.json
//   wait [round] [--timeout S]     block until that round has answers (exit 3 on timeout)
//   answers [round]                print a round's questions with the answers
//   apply-setup                    apply the approved setup items, print what you must run yourself
//   round-check [round]            validate a round file written by an agent
//   decide "[topic]" "[decision]" [--detail "..."]   append to the decision log
//   name [project name]            set the project name shown on the page
//   seed-discovery                 write round 001, the kit's first questions
//   stage [name]                   set the stage (the names in state.json steps, or done)
//   base-settings                  merge the permissions the kit itself needs into .claude/settings.json
//   scan                           read the repository and write .project/scan.json (adopt kit)
//   task add [title]               add a work item (T1, T2 ...) as doing; task [id] [todo|doing|done] changes it
//   milestone [id] [todo|doing|done]   update .project/milestones.json
import { cpSync, existsSync, mkdirSync, openSync, statSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import {
  P, ROOT, addDecision, stageNames, answerLabel, answersPath, getState, listRounds, readDecisions, readJson,
  roundPath, setState, validateRound, writeJson, ROUND_ID,
} from "./lib.mjs";

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name, fallback = null) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : fallback; };
const VALUE_FLAGS = new Set(["--timeout", "--detail", "--port"]);
const positional = rest.filter((a, i) => !a.startsWith("--") && !VALUE_FLAGS.has(rest[i - 1]));
const fail = (msg) => { console.error(msg); process.exit(1); };
const needRound = () => { const id = positional[0]; if (!id || !ROUND_ID.test(id)) fail("Give a round id, for example 001."); return id; };

function uiInfo() {
  const info = readJson(P.uiInfo);
  if (!info) return null;
  try { process.kill(info.pid, 0); return info; } catch { return null; }
}

async function uiStart() {
  const existing = uiInfo();
  if (existing) return console.log(`UI already running: http://127.0.0.1:${existing.port}`);
  const logPath = join(ROOT, ".project", "ui", "server.log");
  const args = [join(ROOT, ".project", "ui", "server.mjs")];
  if (flag("--port")) args.push("--port", flag("--port"));
  const child = spawn(process.execPath, args, { cwd: ROOT, detached: true, stdio: ["ignore", openLog(logPath), openLog(logPath)], env: process.env });
  child.unref();
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 150));
    const info = uiInfo();
    if (info) {
      const url = `http://127.0.0.1:${info.port}`;
      console.log(`UI started: ${url}`);
      if (!rest.includes("--no-open")) {
        try { execFileSync(process.platform === "darwin" ? "open" : "xdg-open", [url], { stdio: "ignore" }); } catch { console.log("Open that address in your browser."); }
      }
      return;
    }
  }
  fail(`The UI did not start. See ${logPath}`);
}
function openLog(path) { mkdirSync(dirname(path), { recursive: true }); return openSync(path, "a"); }

function proposeSetup() {
  if (existsSync(answersPath("000-setup"))) return console.log("Setup was already answered. Nothing to do.");
  const scan = readJson(P.scan, null);
  const items = (readJson(join(P.kit, "catalogue.json"))?.items ?? fail("kit/catalogue.json is missing")).filter((it) => !it.when || get(scan, it.when));
  let node = "unknown"; try { node = execFileSync("node", ["--version"], { encoding: "utf8" }).trim(); } catch { /* ignore */ }
  const hasGit = existsSync(join(ROOT, ".git"));
  const round = {
    id: "000-setup",
    stage: "setup",
    title: "Set up Claude for this project",
    review: {
      title: "Before you start",
      summary: `Nothing is changed until you submit. Each card below is one thing I would add. Recommended items are switched on; change anything. Node ${node}, ${hasGit ? "this folder is a git repository" : "this folder is not a git repository yet"}.${scan ? ` Cards that depend on what I found in your repository (${scan.packages?.map((p) => p.dir).join(", ") || "root"}) are included.` : ""}`,
      ideas: [],
      concerns: [{ title: "Plugins are installed by you", detail: "The kit never changes your user settings. For plugin items I print the exact command after you submit." }],
    },
    questions: items.map((it) => ({
      id: it.id, topic: it.title, type: "approve", text: it.title, group: it.group, detail: it.what, why: it.why,
      warn: it.warn ?? null, files: it.files ?? [], default: it.default !== false,
    })),
  };
  const errors = validateRound(round);
  if (errors.length) fail(`catalogue produced an invalid round: ${errors.join("; ")}`);
  writeJson(roundPath("000-setup"), round);
  console.log(`Wrote ${roundPath("000-setup")} with ${items.length} items.`);
}

async function wait() {
  const id = needRound();
  const limit = Number(flag("--timeout", 570)) * 1000;
  const start = Date.now();
  while (Date.now() - start < limit) {
    if (existsSync(answersPath(id))) return console.log(`answered: ${answersPath(id)}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log(`not answered yet after ${Math.round(limit / 1000)} s. The page is still open; run /kickoff again after you submit.`);
  process.exit(3);
}

function showAnswers() {
  const id = needRound();
  const round = readJson(roundPath(id)) ?? fail(`No round ${id}`);
  const sub = readJson(answersPath(id)) ?? fail(`Round ${id} has no answers yet`);
  console.log(`Round ${id}: ${round.title}`);
  for (const q of round.questions) console.log(`- ${q.topic ?? q.text}\n    ${answerLabel(q, sub.answers?.[q.id])}`);
  if (sub.notes?.trim()) console.log(`Notes: ${sub.notes.trim()}`);
}

// dot-path lookup ("db.mongoose") and "$scan.path" substitution inside an item's actions
const get = (obj, path) => String(path).split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
function subst(value, scan) {
  if (typeof value === "string" && value.startsWith("$scan.")) return get(scan, value.slice(6)) ?? [];
  if (Array.isArray(value)) return value.flatMap((v) => { const r = subst(v, scan); return typeof v === "string" && v.startsWith("$scan.") && Array.isArray(r) ? r : [r]; });
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, subst(v, scan)]));
  return value;
}

// ---- settings merge: objects deep-merge, arrays concatenate without duplicates
function merge(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    const out = [...a];
    for (const x of b) if (!out.some((y) => JSON.stringify(y) === JSON.stringify(x))) out.push(x);
    return out;
  }
  if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = k in a ? merge(a[k], v) : v;
    return out;
  }
  return b;
}

function applySetup() {
  const round = readJson(roundPath("000-setup")) ?? fail("Run propose-setup first.");
  const sub = readJson(answersPath("000-setup")) ?? fail("Setup has no answers yet.");
  const scan = readJson(P.scan, null);
  const shown = new Set(round.questions.map((q) => q.id));
  const items = readJson(join(P.kit, "catalogue.json")).items.filter((it) => shown.has(it.id));
  const applied = [], skipped = [], commands = [], notes = [];
  for (const it of items) {
    const answer = sub.answers?.[it.id];
    const on = answer ? answer.value === true : it.default !== false;
    if (!on) { skipped.push(it.id); continue; }
    for (const raw of it.actions ?? []) {
      const action = subst(raw, scan);
      if (action.copy) {
        const [from, to] = action.copy;
        const source = from.startsWith("project:") ? join(ROOT, from.slice(8)) : join(P.kit, from);
        const target = join(ROOT, to);
        if (!existsSync(source)) { notes.push(`${it.id}: ${from} does not exist, nothing copied`); continue; }
        if (action.ifExists === "skip" && existsSync(target)) { notes.push(`${it.id}: kept your existing ${to}. The kit's version is at ${from.startsWith("project:") ? from.slice(8) : ".project/kit/" + from} for you to merge by hand`); continue; }
        mkdirSync(dirname(target), { recursive: true });
        cpSync(source, target, { recursive: statSync(source).isDirectory() });
      }
      if (action.settings) {
        const file = join(ROOT, ".claude", "settings.json");
        writeJson(file, merge(readJson(file, { $schema: "https://json.schemastore.org/claude-code-settings.json" }), action.settings));
      }
      if (action.mcp) {
        const file = join(ROOT, ".mcp.json");
        writeJson(file, merge(readJson(file, { mcpServers: {} }), { mcpServers: action.mcp }));
      }
      if (action.command) commands.push(action.command);
    }
    applied.push(it.id);
  }
  writeJson(join(ROOT, ".project", "setup-result.json"), { at: new Date().toISOString(), applied, skipped, commands, notes });
  const names = stageNames(), cur = getState().stage;
  const next = names[names.indexOf(cur) + 1];
  if (cur === "setup" && next) setState({ stage: next });
  console.log(`Applied ${applied.length} items: ${applied.join(", ") || "none"}`);
  console.log(`Skipped ${skipped.length}: ${skipped.join(", ") || "none"}`);
  for (const n of notes) console.log(`Note: ${n}`);
  if (commands.length) {
    console.log("\nRun these yourself in a terminal (they change your user settings, so the kit does not):");
    for (const c of commands) console.log(`  ${c}`);
    console.log("If an install says the marketplace is unknown, run `claude plugin marketplace list` and use the name it shows after the @.");
  }
  console.log(`\nStage is now: ${getState().stage}`);
}

function roundCheck() {
  const id = needRound();
  const round = readJson(roundPath(id));
  if (!round) fail(`${roundPath(id)} is missing or not valid JSON`);
  const errors = validateRound(round);
  if (errors.length) fail(`Round ${id} is invalid:\n- ${errors.join("\n- ")}`);
  console.log(`Round ${id} OK: "${round.title}", ${round.questions.length} questions${round.ready ? ", marked ready" : ""}.`);
}

function status() {
  const state = getState();
  const rounds = listRounds();
  const milestones = readJson(P.milestones, []);
  const info = uiInfo();
  console.log(JSON.stringify({
    stage: state.stage, projectName: state.projectName,
    ui: info ? `http://127.0.0.1:${info.port}` : null,
    rounds, pendingRound: rounds.find((r) => !r.answered)?.id ?? null,
    decisions: readDecisions().length,
    milestones: milestones.map((m) => ({ id: m.id, title: m.title, status: m.status })),
    docs: ["PRODUCT.md", "PLAN.md"].map((f) => ({ file: f, exists: existsSync(join(P.docs, f)) })),
    scan: existsSync(P.scan), codebaseMap: existsSync(join(ROOT, "docs", "CODEBASE.md")),
  }, null, 2));
}

function seedDiscovery() {
  if (existsSync(roundPath("001"))) return console.log("Round 001 already exists.");
  const seed = readJson(join(P.kit, "seed", "001-discovery.json")) ?? fail("kit/seed/001-discovery.json is missing");
  const errors = validateRound(seed);
  if (errors.length) fail(`seed is invalid: ${errors.join("; ")}`);
  writeJson(roundPath("001"), seed);
  console.log(`Wrote ${roundPath("001")} with ${seed.questions.length} questions.`);
}

function baseSettings() {
  const file = join(ROOT, ".claude", "settings.json");
  const base = { permissions: { allow: ["Bash(node .project/scripts/kit.mjs *)", "Bash(git add *)", "Bash(git commit *)"] } };
  writeJson(file, merge(readJson(file, { $schema: "https://json.schemastore.org/claude-code-settings.json" }), base));
  console.log("Merged the kit's own permissions into .claude/settings.json");
}

function scanRepo() {
  const out = execFileSync(process.execPath, [join(ROOT, ".project", "scripts", "scan.mjs")], { encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT } });
  process.stdout.write(out);
}

function task() {
  const list = readJson(P.milestones, []);
  if (positional[0] === "add") {
    const title = positional.slice(1).join(" ").trim().slice(0, 120);
    if (!title) fail('Usage: task add "[title]"');
    const id = `T${Math.max(0, ...list.map((m) => Number(String(m.id).replace(/\D/g, "")) || 0)) + 1}`;
    list.push({ id, title, status: "doing", addedAt: new Date().toISOString() });
    writeJson(P.milestones, list);
    return console.log(id);
  }
  return milestone();
}

function milestone() {
  const [id, status] = positional;
  const list = readJson(P.milestones, []);
  const m = list.find((x) => x.id === id) ?? fail(`No milestone ${id}. Known: ${list.map((x) => x.id).join(", ") || "none"}`);
  if (!["todo", "doing", "done"].includes(status)) fail("Status must be todo, doing or done.");
  m.status = status;
  writeJson(P.milestones, list);
  console.log(`${id} is now ${status}`);
}

switch (cmd) {
  case "status": status(); break;
  case "ui-start": await uiStart(); break;
  case "ui-stop": { const i = uiInfo(); if (i) { process.kill(i.pid); console.log("UI stopped"); } else console.log("UI was not running"); break; }
  case "propose-setup": proposeSetup(); break;
  case "wait": await wait(); break;
  case "answers": showAnswers(); break;
  case "apply-setup": applySetup(); break;
  case "round-check": roundCheck(); break;
  case "decide": {
    const [topic, decision] = positional;
    if (!topic || !decision) fail('Usage: decide "[topic]" "[decision]" [--detail "..."]');
    console.log(JSON.stringify(addDecision({ topic, decision, detail: flag("--detail", ""), source: "claude" })));
    break;
  }
  case "stage": {
    const name = positional[0];
    if (!stageNames().includes(name)) fail(`Stage must be one of ${stageNames().join(", ")}`);
    setState({ stage: name }); console.log(`stage: ${name}`); break;
  }
  case "milestone": milestone(); break;
  case "task": task(); break;
  case "scan": scanRepo(); break;
  case "base-settings": baseSettings(); break;
  case "seed-discovery": seedDiscovery(); break;
  case "name": { const n = positional.join(" ").trim().slice(0, 80); if (!n) fail("Give a name."); setState({ projectName: n }); console.log(`name: ${n}`); break; }
  default: fail("Usage: kit.mjs status | scan | task | name | seed-discovery | ui-start | ui-stop | propose-setup | wait [round] | answers [round] | apply-setup | round-check [round] | decide | stage | milestone");
}
