#!/usr/bin/env node
// SubagentStart / SubagentStop hook: keeps a record of every team role's run.
//   .team/[run]/events.jsonl      one line per start and stop, with tokens and estimated cost
//                                 (a stop line also holds the lead's cost so far)
//   .team/[run]/reports/NN-[role].md   the role's final report, saved unchanged
//   The Team tab of the kit page (.project/ui) reads these files.
// [run] is the current git branch with "/" replaced by "-". Never blocks: it always exits 0.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

// List prices in USD per million tokens: [input, output]. Cache reads cost 0.05x input,
// 5-minute cache writes 1.25x, 1-hour cache writes 2x (checked against the costUSD that
// Claude Code reports for the same run). These are estimates, not your bill.
const PRICES = { haiku: [0.1, 0.5], sonnet: [2, 10], opus: [4, 20], fable: [8, 40] };

function usageFromTranscript(path) {
  const byMessage = new Map();
  for (const line of readFileSync(path, "utf8").split("\n")) {
    if (!line.trim()) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    const message = entry.message;
    if (entry.type !== "assistant" || !message?.usage) continue;
    // One API message is logged once per content block. Keep the last copy of each.
    byMessage.set(message.id ?? entry.uuid, message);
  }
  const total = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
  let model = "";
  let costUsd = 0;
  for (const message of byMessage.values()) {
    const u = message.usage;
    model = message.model ?? model;
    const created = u.cache_creation ?? {};
    const w1h = created.ephemeral_1h_input_tokens ?? 0;
    const w5m = created.ephemeral_5m_input_tokens ?? (u.cache_creation_input_tokens ?? 0) - w1h;
    const t = { input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, cacheRead: u.cache_read_input_tokens ?? 0, cacheWrite5m: w5m, cacheWrite1h: w1h };
    for (const key of Object.keys(total)) total[key] += t[key];
    const family = Object.keys(PRICES).find((name) => (message.model ?? "").includes(name));
    if (family) {
      const [inPrice, outPrice] = PRICES[family];
      costUsd += (t.input * inPrice + t.output * outPrice + t.cacheRead * inPrice * 0.05 + t.cacheWrite5m * inPrice * 1.25 + t.cacheWrite1h * inPrice * 2) / 1e6;
    }
  }
  return { model, turns: byMessage.size, tokens: total, costUsd: Number(costUsd.toFixed(5)) };
}

try {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  const input = JSON.parse(raw);
  const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd;
  const branch = execFileSync("git", ["branch", "--show-current"], { cwd: projectDir, encoding: "utf8" }).trim() || "detached";
  const run = branch.replaceAll("/", "-");
  const dir = join(projectDir, ".team", run);
  mkdirSync(join(dir, "reports"), { recursive: true });

  const event = {
    ts: new Date().toISOString(),
    event: input.hook_event_name === "SubagentStart" ? "start" : "stop",
    role: input.agent_type,
    agentId: input.agent_id,
  };

  if (event.event === "stop") {
    if (input.agent_transcript_path && existsSync(input.agent_transcript_path)) {
      Object.assign(event, usageFromTranscript(input.agent_transcript_path));
    }
    const reports = join(dir, "reports");
    const number = String(readdirSync(reports).length + 1).padStart(2, "0");
    const file = `${number}-${input.agent_type}.md`;
    writeFileSync(join(reports, file), `${input.last_assistant_message ?? ""}\n`);
    event.report = file;
    // The lead's own spend so far, from the main session transcript (all its turns, all models).
    if (input.transcript_path && existsSync(input.transcript_path)) {
      const lead = usageFromTranscript(input.transcript_path);
      event.lead = { model: lead.model, turns: lead.turns, costUsd: lead.costUsd };
    }
  }

  appendFileSync(join(dir, "events.jsonl"), `${JSON.stringify(event)}\n`);

} catch (error) {
  // A logging problem must never stop the team. Say it once on stderr and move on.
  console.error(`team-log: ${error.message}`);
}
process.exit(0);
