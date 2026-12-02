# The project kit (`.project/`)

This folder belongs to the **Claude new-project kit**. It holds the state of the product's setup, every decision with its reason, and a small local web page where decisions are taken. Commit it: it is the history of why the product is the way it is.

## Where am I

```bash
node .project/scripts/kit.mjs status      # stage, waiting round, milestones, page address
```

| Stage | What happens | Next |
|---|---|---|
| setup | You approve the setup cards on the page. The kit applies them and commits | Quit and restart Claude Code, then `/kickoff` |
| discovery | A `product-strategist` agent asks questions in rounds, with ideas and concerns | Answer on the page, then `/kickoff` continues |
| planning | A `planner` agent proposes the stack and the milestones | Approve on the page |
| build | `/build [milestone id]` builds one milestone on a branch | Merge it yourself, then the next one |

`/kickoff` is safe to run at any time. It reads `state.json` and continues.

## The decision page

`node .project/scripts/kit.mjs ui-start` prints an address such as `http://127.0.0.1:4321` and opens it. It listens on your own machine only and has no password: do not run it on a shared computer. Tabs: **Now** (the round waiting for you), **Decisions** (every answer), **Docs** (`PRODUCT.md` and `PLAN.md`), **Team** (every agent run, with time and an estimated cost). Stop it with `kit.mjs ui-stop`.

## Files

| File | Written by | Commit |
|---|---|---|
| `state.json`, `milestones.json` | `kit.mjs` only. **Never edit by hand** | Yes |
| `rounds/NNN.json` | An agent: the questions | Yes |
| `rounds/NNN.answers.json` | The page: your answers | Yes |
| `decisions.jsonl` | The page and `kit.mjs decide`. Append-only | Yes |
| `scripts/`, `ui/`, `kit/` | The kit itself: the command, the page, the setup catalogue, optional pieces | Yes |
| `ui/server.log`, `ui/server.json` | The page, while it runs | No (ignored) |
| `../.team/` | A hook: each agent's report, time and cost | No (ignored) |

## Commands

| Job | Command |
|---|---|
| Log a decision by hand | `node .project/scripts/kit.mjs decide "[topic]" "[decision]"` |
| Check a round file an agent wrote | `kit.mjs round-check [NNN]` |
| Read a round's answers | `kit.mjs answers [NNN]` |
| Cost of the latest run | `node .project/scripts/team-status.mjs` |

## Customise

| To change | Edit |
|---|---|
| The questions every product starts with | `kit/seed/001-discovery.json` (only used before round 001 exists) |
| What the setup stage offers | `kit/catalogue.json` |
| The default stack and how the planner works | `.claude/agents/planner.md` |
| Which model a role uses | `model:` in the file under `.claude/agents/` |

## Plugins and servers

The kit never installs a plugin. For plugin cards it printed the commands: run them yourself. The `context7` and `github` cards call hosted services and are off by default. The log of what you approved is in `decisions.jsonl` (stage `setup`).

## Remove the kit

Keep the product docs and the decision log, drop the machinery: delete `.project/scripts`, `.project/ui`, `.project/kit`, `.claude/skills/kickoff`, `.claude/skills/build` and the kit's agents in `.claude/agents/`, and keep `.project/decisions.jsonl` and `docs/`. Nothing else depends on them.

More: the guide this kit comes from, Part 5 (`claude-code-setup-guide`).
