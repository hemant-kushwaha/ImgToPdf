# Release check on real phones (M6)

## Status

M6 OPEN - real-device results not yet provided (D-105)

Every result below reads NOT YET RUN. Nothing in this file is a measurement. The owner deploys, runs the tests on the two phones and fills in the tables. M6 stays open until every row passes.

## Device classes

Device A: a recent iPhone (iPhone 12 or newer, current iOS) on Safari.

Device B: a low-end Android phone with 2 to 3 GB RAM on current stable Chrome.

### Device A

| Field               | Value |
| ------------------- | ----- |
| Model               |       |
| OS version          |       |
| Browser and version |       |
| RAM                 |       |
| Test URL            |       |
| Deployed commit SHA |       |
| Date                |       |
| Tester              |       |

The test URL is a `*.pages.dev` address or a Cloudflare preview URL.

### Device B

| Field               | Value |
| ------------------- | ----- |
| Model               |       |
| OS version          |       |
| Browser and version |       |
| RAM                 |       |
| Test URL            |       |
| Deployed commit SHA |       |
| Date                |       |
| Tester              |       |

## Protocol

Run every row on both devices. Open every PDF in the phone's own viewer.

| ID  | Case                                                                                    |
| --- | --------------------------------------------------------------------------------------- |
| R1  | Add 50 photos from the gallery, taken with the phone's own camera at default settings.  |
| R2  | Create the 50-page PDF at High, in a fresh tab after a reload.                          |
| R3  | Create the 50-page PDF at Medium, in a fresh tab after a reload.                        |
| R4  | Create the 50-page PDF at Small, in a fresh tab after a reload.                         |
| R5  | High, then Medium, then Small, back to back in one tab, to catch memory that builds up. |
| R6  | A sideways photo comes out upright.                                                     |
| R7  | A transparent PNG gets a white background.                                              |
| R8  | A HEIC from the Files app shows the message.                                            |
| R9  | Rotate and reorder show up in the PDF.                                                  |
| R10 | "Take photo" adds an image. A tab reload here is recorded but is not a gate.            |

## Pass rules

- No tab crash or reload during add or build.
- The PDF opens with every page present and in order.
- Printed and handwritten text is readable at 100% zoom at every quality.
- The 50-page PDF is at most 10 MB at Small, 20 MB at Medium and 40 MB at High.
- Build time is recorded for every row. A Medium build on Device B over 90 s is flagged for the owner but is not an automatic fail.

## Results

### Device A results

| ID  | Case                              | Quality     | Images      | Add time    | Build time  | PDF size    | Opened      | Pages in order | Readable    | Crash       | Pass/fail   | Notes       |
| --- | --------------------------------- | ----------- | ----------- | ----------- | ----------- | ----------- | ----------- | -------------- | ----------- | ----------- | ----------- | ----------- |
| R1  | Add 50 photos                     | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R2  | 50 pages, High                    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R3  | 50 pages, Medium                  | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R4  | 50 pages, Small                   | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R5  | High, Medium, Small in one tab    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R6  | Sideways photo upright            | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R7  | Transparent PNG, white background | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R8  | HEIC shows the message            | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R9  | Rotate and reorder in PDF         | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R10 | Take photo adds an image          | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |

### Device B results

| ID  | Case                              | Quality     | Images      | Add time    | Build time  | PDF size    | Opened      | Pages in order | Readable    | Crash       | Pass/fail   | Notes       |
| --- | --------------------------------- | ----------- | ----------- | ----------- | ----------- | ----------- | ----------- | -------------- | ----------- | ----------- | ----------- | ----------- |
| R1  | Add 50 photos                     | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R2  | 50 pages, High                    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R3  | 50 pages, Medium                  | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R4  | 50 pages, Small                   | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R5  | High, Medium, Small in one tab    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R6  | Sideways photo upright            | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R7  | Transparent PNG, white background | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R8  | HEIC shows the message            | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R9  | Rotate and reorder in PDF         | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |
| R10 | Take photo adds an image          | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN    | NOT YET RUN | NOT YET RUN | NOT YET RUN | NOT YET RUN |

## Memory review findings

The code review found no defect that justifies a code change without measurements. What is already in place:

- Canvases are set to 0x0 after use (`prepareImage` and the page encoder).
- The decoded bitmap is closed after every use, including on failure.
- One page is encoded at a time while the PDF is built.
- Thumbnail object URLs are revoked when an image is removed or the list is cleared.

Tests lock this behaviour in: `client/src/lib/image/prepare.test.ts`, `client/src/lib/pdf/encode.test.ts` and `client/src/lib/pdf/build.test.ts`.

Two memory peaks are the first suspects if a phone crashes:

1. The full-resolution decode in `prepareImage`. A 12 to 24 MP photo takes about 48 to 96 MB while decoded. A fix would resize while decoding. This needs a decision before it is built.
2. `pdf-lib` save, at roughly 3 times the PDF size (the document, the saved bytes and the Blob copy). This is an unmeasured estimate. A fix would be a writer that handles only JPEG. This needs a decision before it is built.

Neither fix is made. They stay pending until a real result shows they are needed.

## Failure ladder

If a row fails, change one thing at a time, in this order, and re-run the failing rows. D-050 sets the order of `WORKING_MAX` first and `MAX_IMAGES` last. The High preset step in the middle is added by D-111.

1. Lower `WORKING_MAX` from 2400 to 2000. In the same change, lower High's `maxLong` (2400) to the new `WORKING_MAX` or below, because the test "never asks for more pixels than the working copy has" in `client/src/lib/pdf/options.test.ts` requires every preset `maxLong` to be at most `WORKING_MAX`. This is one change, not two steps. Update with it:
   - `client/src/lib/pdf/encode.test.ts`: the High case pins `maxLong` 2400 (a 2400x1800 draw) and the working copies are stubbed at 2400x1800. Change them to the new values.
   - `client/src/lib/pdf/options.ts`: High `maxLong`.
   - `client/src/lib/image/prepare.test.ts` follows `WORKING_MAX` and needs no edit.
   - The High size limit in the Pass rules may need a review after the change.
2. Lower the High preset further (a D-111 addition, not part of D-050).
3. Lower `MAX_IMAGES` (40, then 30) until every row passes.

## Owner checklist

1. Deploy using the Deploy section of `README.md`.
2. Write down the test URL and the deployed commit SHA in the device tables above.
3. Prepare 50 photos of note pages, one sideways photo, one transparent PNG and one HEIC saved to the Files app.
4. Close other apps and tabs on the phone.
5. Run R1 to R10 on both devices.
6. Fill in the results tables.
7. Ask for the M6 completion run.
