# [Project name]

Started from the project kit. Product scope: `docs/product/PRODUCT.md`. Technical plan: `docs/product/PLAN.md`. Every decision, with its reason: `.project/decisions.jsonl`. Read the part you need before you plan work. Do not re-decide what the log already decided.

## Commands

The milestone M0 fills this in. Until then there is no check command.

- check: `[not set yet]`
- dev: `[not set yet]`

## Rules

- Stack unless `docs/product/PLAN.md` says otherwise: TypeScript, Next.js App Router, Express 5, MongoDB with Mongoose, Zod, Vitest, npm.
- Done means the check command passes and you showed its output.
- Never put a secret in a file that is committed. Real values live in `.env`, which Claude may not read. `.env.example` lists the names.
- Add a test with every new behaviour. Never skip, weaken or delete a test to get green.
- Record a decision that is not obvious from the code: `node .project/scripts/kit.mjs decide "[topic]" "[decision]"`.
