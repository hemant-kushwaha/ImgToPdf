# ImageToPDF: Technical plan

Scope: `docs/product/PRODUCT.md`. Decisions: `.project/decisions.jsonl` (planning: D-053 to D-060).
v1 is a static website. There is no server, API or database (D-041). Every paid service is out (D-060): if a free tier runs out, tell the owner before suggesting an upgrade.

## Stack

| Part       | Choice                                                        | Reason                                                                                                                             |
| ---------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Language   | TypeScript (strict)                                           | Kit default; layout and settings bugs show up at compile time.                                                                     |
| App        | Next.js App Router, React 19, `output: "export"` in `client/` | One package, built as plain static files (D-053, D-045). No API routes, server actions or `next/image` optimisation.               |
| Styling    | Tailwind CSS                                                  | Only the CSS in use is shipped, nothing runs in the browser (D-057).                                                               |
| PDF writer | pdf-lib, loaded with `import()` only when Create is tapped    | Embeds JPEG bytes as they are, exact page sizes, no cost on first load (D-055). Used only inside `lib/pdf/writer.ts`.              |
| Reorder    | `@dnd-kit/core` + `@dnd-kit/sortable`                         | Touch sensor with a short press delay so scrolling still works, keyboard sensor, plus move-earlier and move-later buttons (D-056). |
| Validation | Zod                                                           | Checks the settings read back from `localStorage`; bad or old data falls back to defaults.                                         |
| Tests      | Vitest, Testing Library, jsdom                                | Kit default. Pure rules are unit tested; components with mocked image and PDF modules.                                             |
| Lint       | ESLint (flat config, Next.js rules) run with the `eslint` CLI | Part of `npm run check`.                                                                                                           |
| Hosting    | Cloudflare Pages, free plan                                   | Static files, deploy from GitHub with preview links, headers set in `public/_headers` (D-058).                                     |
| Analytics  | Umami Cloud, free plan                                        | Cookie-free, counts visits and one `pdf_created` event (D-059).                                                                    |
| Packages   | npm, `client/` only, no `server/`, no workspaces              | D-053. The root `package.json` only forwards scripts to `client/`.                                                                 |

Every library is free and open source (MIT). Keep the list above as the full dependency list; adding one needs a decision.

## Architecture

```
 phone / desktop browser (one tab, nothing uploaded)
 ┌───────────────────────────────────────────────────────────────┐
 │ UI (app/, components/)  ── text from text/en.ts               │
 │   │ files              ▲ thumbnails, progress, result         │
 │   ▼                    │                                      │
 │ state/images.ts  (list of PreparedImage, order, rotation)     │
 │   ▲                                                           │
 │ lib/image/detect.ts  → first bytes: jpeg | png | webp | heic  │
 │ lib/image/prepare.ts → decode, upright, white background,     │
 │                        shrink to working JPEG + thumbnail     │
 │                                                               │
 │ Create ─► lib/pdf/build.ts  (one page at a time)              │
 │             ├ lib/pdf/layout.ts  pure page/placement rules    │
 │             ├ lib/pdf/encode.ts  canvas re-encode at quality  │
 │             └ lib/pdf/writer.ts  pdf-lib, loaded on demand    │
 │           ─► Blob ─► size shown ─► <a download> ─► file       │
 │                                                               │
 │ lib/settings.ts ⇄ localStorage (settings only, Zod checked)   │
 │ lib/analytics.ts ─► Umami: page view + "pdf_created", no data │
 └───────────────────────────────────────────────────────────────┘
 Cloudflare Pages serves client/out/ with public/_headers
```

Image pipeline (D-054): each file is read once. `detect` checks the first bytes (the name and MIME type can be wrong). `prepare` decodes with `createImageBitmap(file, { imageOrientation: "from-image" })`, paints onto white (transparent PNGs), shrinks to a working copy of at most 2400 px on the long side, stores it as a JPEG Blob (quality 0.92), and makes a thumbnail Blob of 320 px. The bitmap and canvas are released right away and only Blobs are kept. Images are processed one after another, with "Adding 3 of 12".

Create: for each image in order, `encode` draws the working copy rotated by its rotation, at the quality preset size, into one reused canvas, and returns JPEG bytes. `layout` gives the page size and image box, and `writer` adds the page. One page is in flight at a time, with "Building page 12 of 30". Any change to the list, the settings or the name clears the last result.

The file picker uses `accept="image/jpeg,image/png,image/webp"` so iPhone Safari converts gallery HEIC photos to JPEG itself. A second button uses `capture="environment"` for the camera. HEIC that still arrives (Files app) gets the clear message.

Folders in `client/src/`: `app/` (page, `privacy/`), `components/`, `state/`, `lib/image/`, `lib/pdf/`, `lib/` (settings, filename, analytics), `text/en.ts`. `lib/image` and `lib/pdf` import nothing from React, so later PDF tools can reuse them (D-031).

## Data model

No database and no collections. Data lives in the tab or in `localStorage`.

| Name             | Where                                       | Fields                                                                                                                                                          |
| ---------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PreparedImage`  | Tab memory                                  | `id` (string), `working` (JPEG Blob), `thumbUrl` (object URL), `width`, `height` (px, upright), `rotation` (0, 90, 180, 270)                                    |
| `ImageListState` | Tab memory                                  | `images` (PreparedImage[] in page order), `adding` ({ done, total } or null), `messages` (rejected files, limit reached), `downloaded` (boolean)                |
| `Settings`       | `localStorage` key `imagetopdf.settings.v1` | `pageSize` ("a4", "letter", "fit"), `orientation` ("auto", "portrait", "landscape"), `margin` ("none", "small", "large"), `quality` ("high", "medium", "small") |
| `PdfResult`      | Tab memory                                  | `blob`, `url`, `bytes`, `fileName`                                                                                                                              |

Defaults: A4, Auto, None, Medium (D-034, D-039, D-040). The file name is not stored; it starts as `document-YYYY-MM-DD` in local time (D-049). Object URLs are revoked when an image is removed or the result is replaced.

Layout rules (`layout.ts`, all in PDF points):

- A4 595.28 x 841.89, Letter 612 x 792. Margins: None 0, Small 24 (about 8 mm), Large 48 (about 17 mm).
- Auto: landscape when the upright, rotated image is wider than tall, otherwise portrait. Portrait or Landscape force every page.
- Fit to image: the page has the image's shape, long side 841.89, plus the margin on every side; orientation is ignored.
- The image is scaled to fit inside the margins, keeps its shape and is centred.

Quality presets (starting values, tuned in M6): High 2400 px long side, JPEG 0.85; Medium 1600 px, 0.75; Small 1200 px, 0.6.

## API outline

No HTTP API: the site makes no requests of its own except loading its files and the Umami script. Module boundaries instead:

| Module              | Function                                                              | Purpose                                                                                                                     |
| ------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `lib/image/detect`  | `detectType(bytes): "jpeg" \| "png" \| "webp" \| "heic" \| "unknown"` | Decide from the first 16 bytes.                                                                                             |
| `lib/image/prepare` | `prepareImage(file): Promise<PreparedImage>`                          | Upright, white background, working copy and thumbnail.                                                                      |
| `state/images`      | `imagesReducer(state, action)`                                        | `added`, `rejected`, `removed`, `moved`, `rotated`, `downloaded`, `cleared`; enforces the 50 limit (`MAX_IMAGES` constant). |
| `lib/pdf/layout`    | `layoutPage(img, settings): { pageW, pageH, x, y, w, h }`             | Pure page size and placement.                                                                                               |
| `lib/pdf/encode`    | `encodePage(img, quality): Promise<Uint8Array>`                       | Rotated, resized JPEG for one page.                                                                                         |
| `lib/pdf/writer`    | `createWriter(): Promise<{ addJpegPage, save }>`                      | The only file that imports pdf-lib.                                                                                         |
| `lib/pdf/build`     | `buildPdf(images, settings, onProgress, deps)`                        | Loop, one page at a time; returns a Blob.                                                                                   |
| `lib/settings`      | `loadSettings()`, `saveSettings(s)`                                   | Zod-checked `localStorage`.                                                                                                 |
| `lib/filename`      | `defaultFileName(date)`, `cleanFileName(input)`                       | Pre-filled name; strips unsafe characters, adds `.pdf`.                                                                     |
| `lib/analytics`     | `trackPdfCreated()`                                                   | Sends `pdf_created` with no properties; does nothing when Umami is not loaded.                                              |

## Screens

1. Home (`/`), mobile first. A top bar with the brand links to `/`. On phones it is one column in the order upload, status, grid, settings, create. From the `lg` breakpoint it is two columns:
   - Empty: title and tagline, a large upload card (file icon, heading, "Add images", "Take photo", and the line "Your photos never leave this device" with a lock icon), then a three-step how-it-works list. There is no desktop drop onto the card (D-120).
   - With images: a compact toolbar with "Add more", "Take photo" and the page count ("3 of 50 pages"); the how-it-works list is gone. Thumbnail grid in page order (2 columns on phones, 3 from `sm`, 4 from `md`, 3 inside the left column at `lg`); each card has a page-number chip, a drag handle with a grip hint, rotate, remove, move earlier and move later as icon buttons; press and hold to drag. Messages for rejected files and the 50 limit show in a bordered alert panel, and adding shows a thin progress bar.
   - Settings panel (right column, sticky, own scroll at `lg`): page size, orientation, margins, quality as connected segmented controls. While "Fit to image" is chosen, Orientation is off and a short hint says why.
   - Create panel (below settings in the same column): file name field (pre-filled) with a ".pdf" suffix, a full-width Create button, a progress bar while building, then a success card with the file name, final size and a prominent Download, or an error card with a hint to try Small quality or fewer images.
   - Look: warm off-white paper, near-black ink, one deep teal accent, system fonts, light theme only, no gradients or decorative animation, motion off under `prefers-reduced-motion`.
2. Privacy (`/privacy`): files stay on the device; only settings are saved; Umami Cloud counts visits and PDFs created, with no cookies and no file data.

All text comes from `text/en.ts` (D-044).

## Milestones

| ID  | Title                         | Visible result                                                                         |
| --- | ----------------------------- | -------------------------------------------------------------------------------------- |
| M0  | Scaffold                      | `npm run check` and `npm run dev` work; empty home page builds to static files.        |
| M1  | Add images and see previews   | Pick or photograph images, see thumbnails in order, remove; HEIC and limit messages.   |
| M2  | Create and download a PDF     | A4, Auto, no margin, Medium PDF with progress, final size, file name and Download.     |
| M3  | Reorder and rotate            | Press-and-drag plus move buttons; rotate 90 degrees, reflected in the PDF.             |
| M4  | PDF settings, remembered      | Page size, orientation, margins and quality; last choice kept after reload.            |
| M5  | Privacy, analytics and launch | Privacy page, Umami counts, leave warning, security headers, live on Cloudflare Pages. |
| M6  | Release check on real phones  | 50-image PDFs on a real iPhone and a low-end Android at all three qualities.           |

Details and done criteria: `.project/milestones.json`. Order follows the shippable steps in PRODUCT.md, adjusted so the first PDF arrives in M2.

## Testing

- `npm run check` (root) runs lint, `tsc --noEmit` and `vitest run` in `client/`. It must pass before any milestone is done.
- Unit tests, no browser APIs: `detectType` on real file headers including HEIC; `imagesReducer` (order, limit, move, rotate, remove); `layoutPage` for every page size x orientation x margin x rotation; `cleanFileName` and `defaultFileName`; `loadSettings` with missing, valid and corrupt data.
- `buildPdf` test: small JPEG fixtures and a stub encoder go through the real pdf-lib writer; the result is parsed back with pdf-lib to check page count and page sizes.
- Component tests (Testing Library): adding files with `prepareImage` mocked, rejection messages, create flow with `buildPdf` mocked (loading, success, error), settings saved on change.
- Not testable in jsdom: canvas decoding, EXIF rotation, memory. Covered by the manual device checklist in M6: a sideways phone photo, a transparent PNG, a HEIC from Files, 50 photos at each quality, open the PDF in the phone's viewer.

## Risks

- iPhone Safari memory: the tab is closed without warning when canvases use too much memory. Keep one canvas, set its size to 0 after use, hold only Blobs. If M6 fails, lower the working size to 2000 px, then lower `MAX_IMAGES` (D-050).
- pdf-lib keeps every page's bytes until `save()`, then copies them: peak memory is about twice the PDF size (about 40 MB for 50 High pages). Small and Medium are well under that. If it fails, a small own JPEG-only writer can replace `writer.ts` alone.
- pdf-lib has had no release since 2021. It is isolated in one file for this reason.
- "Leave this page?" is often ignored by iPhone Safari, and a tab reloaded after the camera is not covered anywhere. Low memory use is the main defence.
- Drag on touch: tune the press delay (about 250 ms) on a real phone in M3; the buttons always work.
- Static export: Next.js inline bootstrap scripts need `'unsafe-inline'` in the script part of the CSP. The important rule is `connect-src 'self'` plus the Umami host, so the page cannot send images anywhere.
- Free tiers: Umami Cloud's free plan has a monthly event cap and limited data history; Cloudflare Pages limits builds per month. Report before any upgrade (D-060).
  - UNVERIFIED (written without web access in M5): Umami Cloud free plan roughly 100,000 events a month with limited data history; Cloudflare Pages free plan roughly 500 builds a month. The owner must confirm both numbers on the current Umami and Cloudflare pricing pages before launch.
  - Live address: not created yet. The owner creates the Cloudflare Pages project, which gives a free `*.pages.dev` address, and records it here and in the README.
- CSP hosts: `connect-src` lists both `https://cloud.umami.is` and `https://api-gateway.umami.dev` because the Umami Cloud send host was assumed, not checked. On the live site, check the network tab and console for CSP blocks, then trim `client/public/_headers` and `client/src/lib/headers.test.ts` to match.
- Pages serves `/privacy` from `out/privacy.html`: confirm on the live site that no trailing-slash setting is needed.
- Leave warning: the "downloaded" flag lives in the image list state and resets on any list change (add, remove, move, rotate), not on a settings or name change. There is no clear-all button, so there is no "cleared" action.
- `Permissions-Policy` leaves camera out on purpose, so the "Take photo" capture input is never blocked.

## Open questions

- Fit to image: is "long side the height of A4" the right page size? Assumed here; change in `layout.ts` only.
- Domain: decided to use the free `*.pages.dev` address; the Cloudflare Pages project and its address are still to be created by the owner. A custom domain costs a yearly fee, so it needs the owner's decision.
- Quality presets and the 2400 px working size are starting values, confirmed by the M6 sizes and readability check.
- Umami Cloud free plan: decided to use Umami Cloud; the account and website are still to be created by the owner. Still to confirm on the current pricing page: the event cap, the data history and that no payment details are asked for at sign-up (D-060).
