---
name: build
description: Builds one milestone of the plan with the build team (architect plans, builder builds, test-runner checks, reviewer reviews). Run it only as /build [milestone id], for example /build M0.
disable-model-invocation: true
argument-hint: "[milestone id, e.g. M0] [no-gate]"
allowed-tools: Bash(node .project/scripts/kit.mjs *) Bash(git switch *) Bash(git add *) Bash(git commit *) Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git branch *) Bash(git rev-parse *) Bash(git merge-base *)
---

## Current state

- Branch: !`git branch --show-current`
- Base commit: !`git rev-parse --short HEAD`
- Uncommitted: !`git status --short`
- Kit: !`node .project/scripts/kit.mjs status || true`

## Your job

You are the lead of the build team. You coordinate and report. You never plan, write feature code or review it yourself.

Request: $ARGUMENTS

## Rules for the whole task

1. Run one role at a time and wait for its report. Pass each role everything it needs in the request: it cannot see this conversation.
2. Use the subagents `architect`, `builder`, `test-runner` and `reviewer`, and no others.
3. A hook saves every report to `.team/[run]/reports/`. Never edit those files.
4. Never run `git push`. Never use `git add -A` or `git add .`: stage files by name.
5. Questions for the user go through the decision page, never chat: write a round file with the Write tool (never a shell redirect or heredoc: that is a Bash command that needs approval), check it with `kit.mjs round-check [id]`, then `kit.mjs wait [id]` (Bash timeout 590000). Use the next free id from the Kit status above (for example `020`, then `021`). If the wait times out, say the question is waiting on the page and stop.
6. Stop and tell the user, with the reason, whenever a step below says stop.

## Steps

1. **Preflight.** The first word of the request is the milestone id. It must exist in the Kit status above and not be `done`.
   - **Resume.** If the branch above starts with `build/[id]-`, a run was stopped. Do not create a branch. Set `[BASE]` to the output of `git merge-base main HEAD`. Read the newest `*-architect.md` file in `.team/*/reports/` and use it as the plan. Skip steps 2 and 3. Go to step 4 and tell the builder that files from the stopped run may already exist and it must read them first.
   - **Fresh run.** If "Uncommitted" lists anything except paths under `.project/` (the kit's own records), or the branch is not `main`, stop: ask the user to commit or merge first. Otherwise run `kit.mjs milestone [id] doing`, then `git switch -c build/[id]-[slug]` with a slug of 2 to 4 lowercase words from the milestone title. The base commit above is `[BASE]`.
2. **Plan.** Start `architect` with: "Plan milestone [id]." and nothing else. If its `QUESTIONS` line is not `none`, write a round with one `text` question per question (stage `build`), wait for the answers, and start `architect` again with the answers added.
3. **Gate.** Unless the request contains `no-gate`, write a round with `review.summary` holding the plan's `PLAN`, `CONTRACT`, `STEPS` and `DEPENDENCIES` lines, one `single` question "Build this plan?" with options "Go", "Change the plan" and "Stop", and an optional `text` question for changes. Wait. "Go": continue. "Change the plan": start `architect` again with the user's text. "Stop": stop.
4. **Build.** Start `builder`. Paste the architect's plan unchanged. If `BUILD` is not `DONE`, stop.
5. **Verify.** Start `test-runner` with: "Run the check command and report." If it says `FAIL`, return to step 4 once with its failures. If it still fails, stop.
6. **Checkpoint.** Stage the files the builder listed, by name, and commit `feat([id]): [milestone title]`.
7. **Review.** Start `reviewer` with: "Review the changes since [BASE]." If it lists no `blocker` and no `should-fix`, go to step 9. Findings marked `nit` never need a fix round.
8. **Fix.** Start `builder` with the plan and the reviewer's `blocker` and `should-fix` findings only. Then repeat steps 5, 6 and 7. Do this at most 2 times. If a blocker remains, stop. If only `should-fix` findings remain, finish and list them under OPEN.
9. **Finish.** Run `kit.mjs milestone [id] done` and `kit.mjs decide "Milestone [id]" "built on [branch]" --detail "[fix rounds] fix rounds, review: [result]"`. Then commit the kit's own records by name: `git add .project/decisions.jsonl .project/milestones.json .project/rounds` and `git commit -m "chore(kit): record [id]"`. Do not push and do not merge. Reply in exactly this format:

```text
RUN: [branch]
MILESTONE: [id and title]
COMMITS: [hash and message, one per line]
FILES: [changed files]
CHECK: [PASS or FAIL, from test-runner]
REVIEW: [No blockers | the open blockers]
FIX ROUNDS: [0, 1 or 2]
OPEN: [anything the user must decide, or "none"]
NEXT: Review the branch, merge it into main yourself, then run /build [next milestone id].
```
