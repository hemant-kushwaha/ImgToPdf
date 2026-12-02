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

## Deploy

The site is static files, hosted on Cloudflare Pages with Git integration. The owner does these steps once:

1. In Cloudflare, create a Pages project from the GitHub repository.
2. Set these build settings:
   - Root directory: the repo root (so `.node-version` is read).
   - Build command: `npm ci --prefix client && npm run build`
   - Output directory: `client/out`
3. In Umami Cloud, create a website. Copy its website ID.
4. In the Pages project, set the build environment variable `NEXT_PUBLIC_UMAMI_WEBSITE_ID` to that ID. Without it, no analytics script is loaded.
5. Deploy. The security headers come from `client/public/_headers`.

After the first deploy, open the site, then check the browser console and network tab for blocked requests (see Risks in `docs/product/PLAN.md`).

After the first deploy, run the release check on real phones: see `docs/product/RELEASE.md`.

Live URL: `[to be filled in after launch]`
