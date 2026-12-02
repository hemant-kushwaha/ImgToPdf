---
name: check
description: Run the project's check command (lint, typecheck, tests) and fix what fails. Use before committing, or when the user asks whether the code is clean.
---

1. Find the check command in the Commands section of `CLAUDE.md`, normally `npm run check`. If the section says it is not set yet, say so and stop.
2. Run it. If it passes, report the test counts and stop.
3. If it fails, fix the first failure at its cause, then run it again.
4. After 3 failed rounds, stop and report what still fails and what you tried.

Never make a check pass by deleting or skipping a test, loosening an assertion, adding `eslint-disable`, `@ts-ignore` or `any`, or editing the lint or TypeScript config. If a test itself is wrong, say so and ask.
