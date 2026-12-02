# ImageToPDF

> Started with the Claude new-project kit. When the product has a real description, replace this file. Ask Claude: "Write the README from `docs/product/PRODUCT.md` and the code."

## Working on this project with Claude

| I want to                                           | Do                                                                                                          |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Continue the product setup (setup, questions, plan) | `claude`, then `/kickoff`. It continues where it stopped                                                    |
| Build the next milestone                            | `/build [id]`, for example `/build M0`, then merge its branch into `main`                                   |
| See where things stand                              | `node .project/scripts/kit.mjs status`, or open the decision page: `node .project/scripts/kit.mjs ui-start` |
| Read what was decided and why                       | `docs/product/PRODUCT.md`, `docs/product/PLAN.md`, `.project/decisions.jsonl`                               |

How the kit works, which files it owns and how to remove it: [`.project/README.md`](.project/README.md).

## Commands

- check: `npm run check`
- dev: `npm run dev`
- build: `npm run build` (static files in `client/out/`)
