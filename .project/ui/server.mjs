#!/usr/bin/env node
// The local decision page. Serves .project/ui/index.html and a small JSON API on 127.0.0.1 only.
// No dependencies, no network calls out. Start it with: node .project/scripts/kit.mjs ui-start
//
//   GET  /api/state                       stage, rounds, the first unanswered round, decisions, docs
//   POST /api/rounds/[id]/answers         save answers, record them in the decision log
//   GET  /api/docs/[name]                 one markdown file from docs/product/
//   GET  /api/team[?run=name]             the agent runs recorded by the team-log hook
//
// Safety: it binds to 127.0.0.1, rejects any Host header that is not 127.0.0.1 or localhost (DNS rebinding),
// and a POST must carry the header "x-kit: 1" (a web page on another site cannot send it without your permission).
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  P, ROOT, ROUND_ID, answersPath, getState, listRounds, readDecisions, readJson, recordAnswerDecisions, roundPath, writeJson,
} from "../scripts/lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const arg = (name) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : null; };
const wantedPort = Number(arg("--port") ?? 4321);
let port = wantedPort;

const send = (res, status, body, type = "application/json; charset=utf-8") => {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'" });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
};

function hostOk(req) {
  const host = (req.headers.host ?? "").toLowerCase();
  return host === `127.0.0.1:${port}` || host === `localhost:${port}`;
}

async function readBody(req, limit = 200_000) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("body too large"), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function currentRound() {
  const next = listRounds().find((r) => !r.answered);
  if (!next) return null;
  const round = readJson(roundPath(next.id));
  return round ? { ...round, id: next.id } : null;
}

function teamRuns() {
  const dir = join(ROOT, ".team");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((n) => existsSync(join(dir, n, "events.jsonl")))
    .sort((a, b) => statSync(join(dir, b)).mtimeMs - statSync(join(dir, a)).mtimeMs);
}

function teamSummary(run) {
  const runs = teamRuns();
  const name = run && runs.includes(run) ? run : runs[0];
  if (!name) return { runs: [], summary: null };
  try {
    const out = execFileSync(process.execPath, [join(ROOT, ".project", "scripts", "team-status.mjs"), name, "--json"], {
      encoding: "utf8", env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT }, timeout: 5000,
    });
    return { runs, summary: JSON.parse(out) };
  } catch (error) {
    return { runs, summary: null, error: String(error.message).slice(0, 200) };
  }
}

function validateAnswers(round, body) {
  if (typeof body !== "object" || body === null || typeof body.answers !== "object" || body.answers === null) return "answers must be an object";
  const clean = {};
  for (const q of round.questions) {
    const a = body.answers[q.id];
    if (a === undefined || a === null) {
      if (q.type === "approve") { clean[q.id] = { value: q.default !== false }; continue; }
      if (q.required === false) continue;
      return `Question "${q.topic ?? q.text}" needs an answer`;
    }
    const other = typeof a.other === "string" ? a.other.trim().slice(0, 2000) : "";
    if (q.type === "approve") clean[q.id] = { value: a.value === true };
    else if (q.type === "text") {
      const text = String(a.value ?? "").trim().slice(0, 8000);
      if (!text && q.required !== false) return `Question "${q.topic ?? q.text}" needs an answer`;
      clean[q.id] = { value: text };
    } else if (q.type === "single") {
      const value = String(a.value ?? "");
      const labels = q.options.map((o) => o.label);
      if (!value && !other) return `Question "${q.topic ?? q.text}" needs an answer`;
      if (value && !labels.includes(value)) return `"${value}" is not an option of "${q.topic ?? q.text}"`;
      clean[q.id] = { value, ...(other ? { other } : {}) };
    } else if (q.type === "multi") {
      const value = Array.isArray(a.value) ? a.value.map(String) : [];
      const labels = q.options.map((o) => o.label);
      if (value.some((v) => !labels.includes(v))) return `An option of "${q.topic ?? q.text}" is not valid`;
      if (!value.length && !other && q.required !== false) return `Question "${q.topic ?? q.text}" needs an answer`;
      clean[q.id] = { value, ...(other ? { other } : {}) };
    }
  }
  return { answers: clean, notes: typeof body.notes === "string" ? body.notes.slice(0, 4000) : "" };
}

const server = createServer(async (req, res) => {
  try {
    if (!hostOk(req)) return send(res, 403, { error: "bad host" });
    const url = new URL(req.url, `http://127.0.0.1:${port}`);

    if (req.method === "GET" && url.pathname === "/favicon.ico") { res.writeHead(204); return res.end(); }
    if (req.method === "GET" && url.pathname === "/") return send(res, 200, readFileSync(join(here, "index.html"), "utf8"), "text/html; charset=utf-8");

    if (req.method === "GET" && url.pathname === "/api/state") {
      const state = getState();
      return send(res, 200, {
        state, rounds: listRounds(), current: currentRound(), decisions: readDecisions(),
        milestones: readJson(P.milestones, []),
        docs: existsSync(P.docs) ? readdirSync(P.docs).filter((f) => f.endsWith(".md")) : [],
        now: new Date().toISOString(),
      });
    }

    if (req.method === "GET" && url.pathname.startsWith("/api/docs/")) {
      const name = decodeURIComponent(url.pathname.slice("/api/docs/".length));
      if (!/^[A-Za-z0-9._-]+\.md$/.test(name) || !existsSync(join(P.docs, name))) return send(res, 404, { error: "not found" });
      return send(res, 200, { name, text: readFileSync(join(P.docs, name), "utf8") });
    }

    if (req.method === "GET" && url.pathname === "/api/team") return send(res, 200, teamSummary(url.searchParams.get("run")));

    const post = req.method === "POST" && url.pathname.match(/^\/api\/rounds\/([a-z0-9-]+)\/answers$/);
    if (post) {
      if (req.headers["x-kit"] !== "1") return send(res, 403, { error: "missing x-kit header" });
      if (!(req.headers["content-type"] ?? "").startsWith("application/json")) return send(res, 415, { error: "send JSON" });
      const id = post[1];
      if (!ROUND_ID.test(id) || !existsSync(roundPath(id))) return send(res, 404, { error: "no such round" });
      if (existsSync(answersPath(id))) return send(res, 409, { error: "this round was already answered" });
      const round = readJson(roundPath(id));
      let body;
      try { body = JSON.parse(await readBody(req)); } catch (e) { return send(res, e.status ?? 400, { error: e.status ? e.message : "invalid JSON" }); }
      const checked = validateAnswers(round, body);
      if (typeof checked === "string") return send(res, 422, { error: checked });
      const record = { round: id, submittedAt: new Date().toISOString(), ...checked };
      writeJson(answersPath(id), record);
      const decisions = recordAnswerDecisions(id, { ...round, stage: round.stage ?? getState().stage }, record);
      return send(res, 200, { ok: true, decisions: decisions.length });
    }

    return send(res, 404, { error: "not found" });
  } catch (error) {
    return send(res, error.status ?? 500, { error: String(error.message).slice(0, 200) });
  }
});

function listen(p, triesLeft = 20) {
  port = p;
  server.once("error", (e) => {
    if (e.code === "EADDRINUSE" && triesLeft > 0) listen(p + 1, triesLeft - 1);
    else { console.error(e.message); process.exit(1); }
  });
  server.listen(p, "127.0.0.1", () => {
    writeFileSync(P.uiInfo, `${JSON.stringify({ pid: process.pid, port, startedAt: new Date().toISOString() })}\n`);
    console.log(`Decision page on http://127.0.0.1:${port}`);
  });
}
listen(wantedPort);

const cleanup = () => { try { unlinkSync(P.uiInfo); } catch { /* already gone */ } process.exit(0); };
process.on("SIGTERM", cleanup);
process.on("SIGINT", cleanup);
