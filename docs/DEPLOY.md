# Deploying ImageToPDF

ImageToPDF is a static website. There is no server, API or database. The build writes plain files to `client/out/`, and Cloudflare Pages serves them for free on a `*.pages.dev` address.

Run these steps once. After that, every push to `main` deploys by itself.

## What you need

- A GitHub account with the repository (`hemant-kushwaha/ImgToPdf`).
- A free Cloudflare account.
- Optional: a free Umami Cloud account, for visit counts.
- Node 22.22.2 or newer, only to build on your own computer. Cloudflare reads the version from `.node-version` in the repository root.

## 1. Check the build on your computer

```bash
npm ci --prefix client
npm run check
npm run build
```

`npm run check` must pass. `npm run build` writes the site to `client/out/`. You should see `index.html`, `privacy.html` and `_headers` there.

## 2. Push `main` to GitHub

Cloudflare deploys from GitHub, so push your local commits:

```bash
git push origin main
```

The phone tests must run on the commit that has the final UI (`479b849` or later).

## 3. Create the Cloudflare Pages project

1. Sign in at https://dash.cloudflare.com.
2. Go to **Workers & Pages**, then **Create**, then the **Pages** tab, then **Connect to Git**.
3. Connect your GitHub account and choose the `ImgToPdf` repository.
4. Set the production branch to `main`.
5. Use these build settings:

   | Setting                | Value                                     |
   | ---------------------- | ----------------------------------------- |
   | Framework preset       | None                                      |
   | Root directory         | Leave blank (the repo root)               |
   | Build command          | `npm ci --prefix client && npm run build` |
   | Build output directory | `client/out`                              |

   Leave the root directory blank. That makes Cloudflare read `.node-version` from the repo root.

6. If the build fails with a Node version error, add the environment variable `NODE_VERSION` with the value `22.22.2` under **Settings**, **Environment variables**, **Production**, then redeploy.
7. Click **Save and Deploy**. When it finishes you get an address like `https://<project-name>.pages.dev`.

### If your project runs `npx wrangler deploy`

Cloudflare may create the project as a Worker (Workers Builds) instead of a Pages project. Its deploy command is then `npx wrangler deploy`. The repo has a `wrangler.jsonc` at the root that points wrangler at `client/out`, so that deploy works. Keep the build command as `npm ci --prefix client && npm run build`. Without the file, the deploy fails with "Could not detect a directory containing static files".

## 4. Environment variables

There is one variable, and it is optional.

| Name                           | Needed?  | What it does                                                     |
| ------------------------------ | -------- | ---------------------------------------------------------------- |
| `NEXT_PUBLIC_UMAMI_WEBSITE_ID` | Optional | Turns on Umami analytics. Without it, no analytics script loads. |

You can skip it for the first deploy. The phone tests do not need analytics.

To turn analytics on:

1. Create a free account at https://cloud.umami.is.
2. Add a website and copy its website ID.
3. In the Pages project, go to **Settings**, then **Environment variables**, then add `NEXT_PUBLIC_UMAMI_WEBSITE_ID` for **Production**.
4. Redeploy (**Deployments**, then **Retry deployment**, or push a new commit). The value is written into the site at build time, so a change needs a new build.

For `npm run dev` on your computer, put the same line in `client/.env.local`. Never commit a `.env` file. `.env.example` lists the names only.

## 5. Check the live site

Open the `*.pages.dev` address and check:

1. `/` loads the redesigned page, and `/privacy` opens.
2. In the browser's DevTools, Network tab, click the page request. The response headers should include `Content-Security-Policy`, `X-Content-Type-Options` and `Referrer-Policy`. They come from `client/public/_headers`.
3. The Console shows no red CSP errors, and the Network tab shows no blocked requests.
4. If you set the Umami ID, the Umami dashboard shows a page view. Create a PDF and check that a `pdf_created` event appears.
5. Add a few images, build a PDF and download it, to be sure the whole flow works on the live site.

Things to confirm and then tell Claude:

- **CSP hosts.** `_headers` allows two Umami hosts, `https://cloud.umami.is` and `https://api-gateway.umami.dev`. If the Network tab shows that only one is used, the other can be removed. Claude trims `client/public/_headers` and `client/src/lib/headers.test.ts` to match.
- **Free-plan limits.** `docs/product/PLAN.md` lists the Umami and Cloudflare free-plan limits as unverified. Check the current numbers on their pricing pages. If a limit runs out, report it before paying for anything.

## 6. Record the address

1. Put the address in the `Live URL` line of `README.md`.
2. Record it in `docs/product/PLAN.md` under Risks, where it says the live address is not created yet.

You can ask Claude to do both once you send the address.

## 7. Run the release check on real phones

The steps are in `docs/product/RELEASE.md`.

1. Write the test URL and the deployed commit SHA into the device tables. Cloudflare shows the SHA on the deployment.
2. Run R1 to R10 on a real iPhone (Safari) and on a low-end Android phone (Chrome).
3. Open Claude Code in this folder and run `/build M6`.
4. Send the measured results in the round it opens. If a row fails, Claude tunes the limits one step at a time and you test again. M6 is done when every row passes.

## Troubleshooting

| Problem                               | What to try                                                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Build fails with a Node version error | Add `NODE_VERSION` = `22.22.2` in the Pages environment variables.                                                       |
| Build fails with "module not found"   | Check that the build command is exactly `npm ci --prefix client && npm run build`, and that the root directory is blank. |
| The site shows a blank page or 404    | Check that the output directory is `client/out`, not `out` or `client`.                                                  |
| No security headers on the live site  | Check that `_headers` is in `client/out/` after the build. It is copied from `client/public/_headers`.                   |
| `/privacy` gives a 404                | Open `/privacy.html`. If that works, tell Claude, because the site may need a trailing-slash setting.                    |
| Console shows CSP errors for Umami    | Note the blocked host and tell Claude. The allowed hosts in `_headers` may need to change.                               |
| No analytics events                   | Check that `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set for Production and that you redeployed after setting it.                |
