# ImageToPDF: Product

## Summary

ImageToPDF is a free, simple, fast website that turns several images into one PDF (D-016, D-017). It is designed first for a student on a phone who photographs pages of notes or assignments and needs one PDF to submit (D-025). Everything happens in the browser: images never leave the device, and there are no accounts, payments, ads or backend (D-026, D-036, D-041). v1 lets the user add up to 50 images, put them in order, rotate or remove them, choose page and quality settings, name the file and download one PDF (D-046).

## Problem

Students, office workers and everyday users often need to combine photos, scans or several images into one PDF for assignments, applications, forms and sharing (D-018). Today they use random online converters, mobile apps or desktop software. These often have annoying ads, file size limits, confusing screens, privacy concerns or extra steps (D-019). ImageToPDF is a clean, free, straightforward alternative that never uploads the user's files (D-019, D-031).

## Users

- Primary: a student on a phone, photographing pages of notes, assignments or documents (D-025, D-031).
- Also: office workers and everyday internet users converting photos or scans for forms and applications (D-018).
- Anyone on the internet can use it, with no sign-up (D-021, D-023).
- Devices: recent Safari on iPhone, Chrome on Android, and current desktop browsers (D-043).

## v1 scope (must have)

1. Add images from files or gallery, or take a photo with the phone camera (D-032, D-046).
2. Accept JPG, JPEG, PNG and WEBP; show a clear message for HEIC and any other unsupported file (D-024, D-029).
3. Up to 50 images per PDF; each image is shrunk to a sensible size when added (D-033).
4. Previews of the images, in the order picked, with new ones added at the end (D-042).
5. Drag to reorder; per image, rotate 90 degrees and remove (D-028, D-046).
6. Page size: A4, Letter or Fit to image. Margins: None, Small or Large (D-034).
7. Orientation: Auto per page, with Portrait or Landscape to force all pages (D-039).
8. Quality: High, Medium or Small, with Medium selected by default (D-027, D-040).
9. Rename the file, with a pre-filled name such as "document-2026-12-02" (D-032, D-049).
10. Show the final PDF size (D-032).
11. Download one PDF (D-024, D-046).
12. Remember only the last settings on the device (D-035).
13. A line under the add button saying the photos never leave the device, and a short privacy page naming the analytics tool (D-049).
14. The browser's "Leave this page?" warning while images are in the list and no PDF has been downloaded (D-049, D-052).
15. Cookie-free analytics counting visitors and PDFs created (D-030, D-046).
16. English only, with all text kept in one place for later translation (D-044, D-045).

Quality bar for v1 (D-052):

- Clean, modern, minimal, mobile-first interface, with as few steps as possible from adding images to downloading.
- Clear validation errors (wrong file type, too many images), visible loading while images are processed and the PDF is built, and a clear success state when the PDF is ready.
- Image orientation and PDF page dimensions are handled correctly for every page size, orientation and rotation.
- Fast first load and good performance on phones (D-045).

Assumption: default page size is A4 with no margin, as described in the option the user chose in round 003 (D-034). Default orientation is Auto.

## Later (not v1)

- A Share button on phones that hands the PDF to other apps (D-047).
- Working offline after the first visit (D-047).
- Other PDF tools, such as merging PDFs, each on its own page (D-031, D-047).
- Any new feature idea raised during development goes on this list, unless it is needed for reliability or correctness (D-052).

## Out of scope

Not in v1 (D-024, D-036, D-041, D-047):

- Accounts or login; payments, tips or ads.
- Any upload of images to a server; a backend or database.
- Saving images between visits.
- HEIC conversion.
- Cropping, filters or any editing beyond rotate.
- Sorting by name.
- Languages other than English.
- Support for older browsers.

## Main flows

1. Make a PDF on a phone (main flow)
   1. The student opens the site and sees the add button with the note that photos never leave the device.
   2. They pick images from the gallery or take photos with the camera. Each image is shrunk and shown as a preview at the end of the list.
   3. Unsupported files (such as HEIC) or files past the 50-image limit get a clear message; the rest are added.
   4. They drag images into order, rotate any that are sideways and remove any they do not want.
   5. They check the settings (page size, orientation, margins, quality), which start from their last choices or the defaults.
   6. They keep or change the pre-filled file name.
   7. They create the PDF, see a loading state, then a success state with the final size.
   8. They download the PDF. If the size is too big for a portal, they switch quality and create it again.
2. Leaving by accident: while images are in the list and no PDF has been downloaded, leaving the page shows the browser's "Leave this page?" warning (D-049).
3. Privacy check: a user opens the short privacy page and sees that files stay on the device and which analytics tool is used (D-049).

## Data

- On the user's device: only the last chosen settings (page size, orientation, margins, quality) (D-035). Assumption: the file name is not remembered.
- Images exist only in the open browser tab and are gone when the tab closes. They are never uploaded or stored (D-026, D-031, D-035).
- Analytics: page visits and a "PDF created" count only, never file names, chosen names or image content (D-030, round 005 detail).
- No accounts, no database, no server-side data (D-041).

## Constraints

- A usable v1 in 2 to 4 weeks, built by one developer (D-022).
- Static website on free static hosting; Next.js for the frontend; no backend server, database, authentication or file uploads. The kit's default Express and MongoDB are not used (D-041, D-045).
- All image processing and PDF generation happen in the browser (D-026, D-045).
- Large images are optimised before PDF generation to control memory on low-end phones (D-038, D-045).
- Camera and gallery uploads must work on the supported mobile browsers (D-043, D-045).
- Modular, maintainable code that can be extended with more PDF tools later (D-031, D-045, D-052).
- No new features or infrastructure beyond the agreed scope during development (D-045, D-052).

## Success measures

- Within three months of launch: 500 unique visitors and 100+ PDFs created per week, both read from the cookie-free analytics (D-037, D-048).
- PDF creation works reliably on mobile and desktop (D-048).
- Release gate: a 50-image PDF is created without crashing on a real iPhone and on a low-end Android phone (D-050).
- Release check: PDFs are readable and reasonably sized at High, Medium and Small quality (D-052).

## Risks and assumptions

- Memory on cheap phones: 50 photos can crash a low-end phone even after shrinking. If the release test fails, lower the image limit until it passes rather than ship crashes (D-050).
- Scope is full for 2 to 4 weeks. Assumption: build in shippable steps (1: add, previews, reorder, remove, one A4 Medium PDF, download; 2: rotate, quality, final size, rename, camera; 3: page size, orientation, margins, analytics), and ship what is finished rather than cut quality (round 005 concern).
- Drag to reorder can fight with page scrolling on phones and does not suit keyboard or screen-reader users. Test early on a real phone; move-earlier and move-later buttons are a fallback the technical plan can decide (round 005 concern).
- Lost work: a phone may reload the tab when switching to the camera or another app, losing the image list, since images are not saved (D-035, round 003 concern). The leave warning covers only deliberate navigation.
- Analytics: some cookie-free tools are paid or need self-hosting, which would add a server. Check this before choosing, and name the tool on the privacy page (D-049, round 005 concern).
- Without accounts or cookies, "regular users" cannot be counted exactly; weekly PDFs created stands in for it (D-037).
- Assumption: no failure count or feedback link in v1; both were suggested in round 005 but not decided, so they sit with the Later ideas.

## Decisions

- D-016, D-017: Working name ImageToPDF; a simple, fast website that turns several images into one PDF.
- D-018, D-019: For students, office workers and everyday users tired of ad-heavy, confusing converters.
- D-020, D-021: Web app that works on a phone, open to anyone on the internet.
- D-022, D-023: Usable v1 in 2 to 4 weeks; success goal with no registration.
- D-024: Initial v1 list; no accounts, payments or cloud storage; client-side processing.
- D-025: First screen designed for a student on a phone photographing pages.
- D-026: Conversion only in the browser, no server.
- D-027: Quality choice High, Medium, Small.
- D-028: Per-image actions are remove and rotate 90 degrees.
- D-029: No HEIC support; show a clear message.
- D-030: Privacy-friendly, cookie-free analytics.
- D-031: Mobile-first, never upload or store files, code ready for more PDF tools.
- D-032: Camera, final PDF size and rename are in v1; Share and offline go to Later.
- D-033: Up to 50 images, each shrunk when added.
- D-034: A4, Letter, Fit to image; margins None, Small, Large.
- D-035: Only the last settings are remembered on the device.
- D-036: No earning in v1.
- D-037: Measure is 500 unique visitors and 100+ PDFs created per week.
- D-038: Handle large images efficiently on low-end phones; no extra features.
- D-039: Orientation Auto per page, with Portrait or Landscape to force all.
- D-040: Medium is the default quality.
- D-041: Static site, no backend or database; Express and MongoDB not used.
- D-042: Images appear in the order picked, new ones at the end.
- D-043: Recent Safari on iPhone, Chrome on Android, current desktop browsers.
- D-044: English only, all text in one place.
- D-045: Next.js, fully client-side, optimised images, fast loading, modular.
- D-046, D-047, D-048: v1 includes, excludes with the Later list, and success measure approved.
- D-049: Privacy line and page, leave warning, pre-filled file name.
- D-050: 50-image release test on real devices; lower the limit if it fails.
- D-052: Implementation priorities; new ideas go to Later.
