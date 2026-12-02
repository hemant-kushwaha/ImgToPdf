#!/usr/bin/env node
// Summarises a team run from .team/[run]/events.jsonl (written by .claude/hooks/team-log.mjs).
// Usage: node scripts/team-status.mjs [run] [--json]
// With no run name it uses the most recently changed run. Cost is an estimate from list prices.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const asJson = args.includes("--json");
const root = join(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), ".team");
if (!existsSync(root)) {
  console.error("No .team folder yet. Run /build first.");
  process.exit(1);
}

const runs = readdirSync(root).filter((name) => statSync(join(root, name)).isDirectory());
const run =
  args.find((a) => !a.startsWith("--")) ??
  runs.sort((a, b) => statSync(join(root, b)).mtimeMs - statSync(join(root, a)).mtimeMs)[0];
if (!run || !existsSync(join(root, run, "events.jsonl"))) {
  console.error(`No events for run "${run}". Runs: ${runs.join(", ") || "none"}`);
  process.exit(1);
}

const events = readFileSync(join(root, run, "events.jsonl"), "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));

// One row per agent invocation: pair each start with its stop by agentId.
const rows = new Map();
for (const e of events) {
  const row = rows.get(e.agentId) ?? { agentId: e.agentId, role: e.role };
  if (e.event === "start") row.startedAt = e.ts;
  if (e.event === "stop") {
    row.endedAt = e.ts;
    Object.assign(row, { model: e.model, turns: e.turns, tokens: e.tokens, costUsd: e.costUsd, report: e.report });
  }
  rows.set(e.agentId, row);
}
const roles = [...rows.values()].map((r) => ({
  ...r,
  state: r.endedAt ? "done" : "running",
  seconds: r.startedAt && r.endedAt ? Math.round((new Date(r.endedAt) - new Date(r.startedAt)) / 1000) : null,
}));

const sum = (key) => roles.reduce((total, r) => total + (r[key] ?? 0), 0);
// The lead's own spend: the last snapshot a stop event carried (null on older records).
const lead = [...events].reverse().find((e) => e.lead)?.lead ?? null;
const summary = {
  run,
  state: roles.some((r) => r.state === "running") ? "running" : "idle",
  startedAt: roles[0]?.startedAt ?? null,
  lastEventAt: events.at(-1)?.ts ?? null,
  agentRuns: roles.length,
  fixRounds: Math.max(0, roles.filter((r) => r.role === "builder").length - 1),
  totalSeconds: sum("seconds"),
  totalTurns: sum("turns"),
  rolesCostUsd: Number(sum("costUsd").toFixed(4)),
  lead,
  totalCostUsd: Number((sum("costUsd") + (lead?.costUsd ?? 0)).toFixed(4)),
  roles,
};

if (asJson) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  const pad = (value, width) => String(value ?? "-").padEnd(width);
  console.log(`Run ${run}: ${summary.state}, ${summary.agentRuns} agent runs, ${summary.fixRounds} fix rounds`);
  console.log(`${pad("role", 20)}${pad("model", 18)}${pad("turns", 7)}${pad("sec", 6)}${pad("cost $", 9)}report`);
  for (const r of roles) {
    console.log(
      pad(r.role, 20) + pad(r.model, 18) + pad(r.turns, 7) + pad(r.seconds, 6) + pad(r.costUsd?.toFixed(4), 9) + (r.report ?? r.state),
    );
  }
  console.log(`${pad("lead", 20)}${pad(lead?.model, 18)}${pad(lead?.turns, 7)}${pad("", 6)}${lead ? lead.costUsd.toFixed(4) : "-"}`);
  console.log(`${pad("total", 20)}${pad("", 18)}${pad(summary.totalTurns, 7)}${pad(summary.totalSeconds, 6)}${summary.totalCostUsd.toFixed(4)}`);
}
