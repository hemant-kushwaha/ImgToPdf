// Shared helpers for the kit: paths, JSON files, the decision log, round validation.
// Used by .project/scripts/kit.mjs and .project/ui/server.mjs. No dependencies.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = process.env.CLAUDE_PROJECT_DIR ?? join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const P = {
  state: join(ROOT, ".project", "state.json"),
  decisions: join(ROOT, ".project", "decisions.jsonl"),
  rounds: join(ROOT, ".project", "rounds"),
  milestones: join(ROOT, ".project", "milestones.json"),
  kit: join(ROOT, ".project", "kit"),
  uiInfo: join(ROOT, ".project", "ui", "server.json"),
  docs: join(ROOT, "docs", "product"),
  drafts: join(ROOT, ".project", "drafts"),
  scan: join(ROOT, ".project", "scan.json"),
};
// A kit may set "steps" in state.json: [["scan", "Scan"], ...]. The new-project kit uses the default.
export const DEFAULT_STEPS = [["setup", "Setup"], ["discovery", "Discovery"], ["planning", "Planning"], ["build", "Build"]];
export const getSteps = () => (getState().steps?.length ? getState().steps : DEFAULT_STEPS);
export const stageNames = () => [...getSteps().map((s) => s[0]), "done"];

export function readJson(path, fallback = null) {
  try { return JSON.parse(readFileSync(path, "utf8")); } catch { return fallback; }
}
export function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(tmp, path);
}

export function getState() {
  return readJson(P.state, { stage: "setup", projectName: null, createdAt: new Date().toISOString() });
}
export function setState(patch) {
  const next = { ...getState(), ...patch };
  writeJson(P.state, next);
  return next;
}

// ---- decisions: one JSON line each, append-only
export function readDecisions() {
  if (!existsSync(P.decisions)) return [];
  return readFileSync(P.decisions, "utf8").split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
}
export function addDecision({ stage, topic, decision, detail = "", source = "ui", round = null }) {
  mkdirSync(dirname(P.decisions), { recursive: true });
  const id = `D-${String(readDecisions().length + 1).padStart(3, "0")}`;
  const entry = { id, ts: new Date().toISOString(), stage: stage ?? getState().stage, topic, decision, detail, source, round };
  appendFileSync(P.decisions, `${JSON.stringify(entry)}\n`);
  return entry;
}

// ---- rounds: .project/rounds/[id].json holds questions, [id].answers.json holds the reply
export const ROUND_ID = /^[a-z0-9][a-z0-9-]{0,40}$/;
export const roundPath = (id) => join(P.rounds, `${id}.json`);
export const answersPath = (id) => join(P.rounds, `${id}.answers.json`);
export function listRounds() {
  if (!existsSync(P.rounds)) return [];
  return readdirSync(P.rounds)
    .filter((f) => f.endsWith(".json") && !f.endsWith(".answers.json"))
    .map((f) => f.slice(0, -5))
    .sort()
    .map((id) => {
      const round = readJson(roundPath(id));
      return { id, title: round?.title ?? id, stage: round?.stage ?? null, answered: existsSync(answersPath(id)) };
    });
}

const TYPES = ["text", "single", "multi", "approve"];
export function validateRound(round) {
  const errors = [];
  const bad = (m) => errors.push(m);
  if (!round || typeof round !== "object") return ["not a JSON object"];
  if (typeof round.title !== "string" || !round.title.trim()) bad("title is required");
  if (round.stage !== undefined && typeof round.stage !== "string") bad("stage must be a string");
  if (round.review !== undefined) {
    const r = round.review;
    if (typeof r !== "object" || r === null) bad("review must be an object");
    else {
      if (r.summary !== undefined && typeof r.summary !== "string") bad("review.summary must be a string");
      if (r.title !== undefined && typeof r.title !== "string") bad("review.title must be a string");
      for (const key of ["ideas", "concerns"]) {
        if (r[key] === undefined) continue;
        if (!Array.isArray(r[key])) bad(`review.${key} must be a list`);
        else r[key].forEach((x, i) => { if (typeof x?.title !== "string") bad(`review.${key}[${i}].title is required`); });
      }
    }
  }
  if (!Array.isArray(round.questions) || round.questions.length < 1) return [...errors, "questions must be a non-empty list"];
  const approvals = round.questions.filter((q) => q.type === "approve").length;
  if (round.questions.length - approvals > 14) bad("at most 14 questions in one round (approve switches are counted separately)");
  if (approvals > 30) bad("at most 30 approve switches in one round");
  const seen = new Set();
  round.questions.forEach((q, i) => {
    const at = `questions[${i}]`;
    if (typeof q.id !== "string" || !/^[a-z0-9_-]{1,40}$/i.test(q.id)) bad(`${at}.id must be a short id`);
    else if (seen.has(q.id)) bad(`${at}.id "${q.id}" is used twice`);
    else seen.add(q.id);
    if (typeof q.text !== "string" || !q.text.trim()) bad(`${at}.text is required`);
    if (!TYPES.includes(q.type)) bad(`${at}.type must be one of ${TYPES.join(", ")}`);
    if (q.type === "single" || q.type === "multi") {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 9) bad(`${at}.options needs 2 to 9 entries`);
      else q.options.forEach((o, j) => { if (typeof o?.label !== "string" || !o.label.trim()) bad(`${at}.options[${j}].label is required`); });
    }
    if (q.type === "approve" && q.default !== undefined && typeof q.default !== "boolean") bad(`${at}.default must be true or false`);
  });
  return errors;
}

export function answerLabel(question, answer) {
  if (!answer) return "(no answer)";
  const other = answer.other ? ` + "${answer.other}"` : "";
  switch (question.type) {
    case "approve": return answer.value === true ? "Approved" : "Skipped";
    case "multi": return `${(answer.value ?? []).join(", ") || "(none)"}${other}`;
    case "single": return `${answer.value ?? "(none)"}${other}`;
    default: return String(answer.value ?? "").trim() || "(blank)";
  }
}

// Turn a submitted answer file into decision-log entries (one per question).
export function recordAnswerDecisions(id, round, submitted, source = "ui") {
  const out = [];
  for (const q of round.questions) {
    const a = submitted.answers?.[q.id];
    if (!a) continue;
    out.push(addDecision({ stage: round.stage, topic: q.topic ?? q.text.slice(0, 60), decision: answerLabel(q, a), detail: q.text, source, round: id }));
  }
  if (submitted.notes?.trim()) out.push(addDecision({ stage: round.stage, topic: "Notes", decision: submitted.notes.trim().slice(0, 600), detail: `Free-text note on round ${id}`, source, round: id }));
  return out;
}
