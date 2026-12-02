---
name: commit
description: Commit the current changes with a Conventional Commits message
disable-model-invocation: true
allowed-tools: Bash(git add *) Bash(git commit *) Bash(git status *) Bash(git diff *) Bash(git log *) Bash(git branch *)
argument-hint: "[optional note for the message]"
---

## Current state

- Branch: !`git branch --show-current`
- Status: !`git status --short`
- Changed files: !`git diff HEAD --stat`
- Recent messages: !`git log --oneline -5`

## Task

Commit the changes above. Note from the user: $ARGUMENTS

1. If the branch is `main`, stop and ask for a branch name.
2. Read the full diff with `git diff HEAD`. If it contains a secret, a `.env` file, or debug leftovers such as `console.log`, stop and say so.
3. Stage files by name. Never use `git add -A` or `git add .`.
4. Write the message as `type(scope): summary` in under 72 characters. The type is one of feat, fix, test, refactor, docs, chore. The scope is the package or area, for example `client` or `server`. Add a body only when the reason is not obvious from the diff.
5. Commit. Do not push.

Report the commit hash and message.
