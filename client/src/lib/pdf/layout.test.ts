import { describe, expect, it } from "vitest";
import type { Rotation } from "@/lib/image/prepare";
import { A4, LETTER, layoutPage, rotatedSize } from "./layout";
import {
  DEFAULT_PDF_SETTINGS,
  MARGINS,
  ORIENTATIONS,
  PAGE_SIZES,
  type PdfSettings,
} from "./options";

function layout(width: number, height: number, rotation: Rotation = 0) {
  return layoutPage({ width, height, rotation }, DEFAULT_PDF_SETTINGS);
}

function expectRatioKept(
  width: number,
  height: number,
  rotation: Rotation = 0,
) {
  const l = layout(width, height, rotation);
  const shape = rotatedSize(width, height, rotation);
  expect(l.w / l.h).toBeCloseTo(shape.width / shape.height, 6);
}

describe("rotatedSize", () => {
  it("swaps width and height for 90 and 270 and keeps 0 and 180", () => {
    expect(rotatedSize(1200, 1600, 0)).toEqual({ width: 1200, height: 1600 });
    expect(rotatedSize(1200, 1600, 180)).toEqual({ width: 1200, height: 1600 });
    expect(rotatedSize(1200, 1600, 90)).toEqual({ width: 1600, height: 1200 });
    expect(rotatedSize(1200, 1600, 270)).toEqual({ width: 1600, height: 1200 });
  });
});

describe("layoutPage with rotation", () => {
  it("keeps a 1200x1600 image on an A4 portrait page at 0 and 180", () => {
    for (const rotation of [0, 180] as const) {
      const l = layout(1200, 1600, rotation);
      expect(l.pageW).toBe(A4.width);
      expect(l.pageH).toBe(A4.height);
    }
  });

  it("puts a 1200x1600 image on an A4 landscape page at 90 and 270, full height and centred in x", () => {
    for (const rotation of [90, 270] as const) {
      const l = layout(1200, 1600, rotation);
      expect(l.pageW).toBe(A4.height);
      expect(l.pageH).toBe(A4.width);
      expect(l.h).toBeCloseTo(A4.width, 6);
      expect(l.y).toBeCloseTo(0, 6);
      expect(l.x).toBeCloseTo((A4.height - l.w) / 2, 6);
      expect(l.x).toBeGreaterThan(0);
    }
  });

  it("puts a 1600x1200 image at 90 on a portrait page and keeps a square portrait", () => {
    const l = layout(1600, 1200, 90);
    expect(l.pageW).toBe(A4.width);
    expect(l.pageH).toBe(A4.height);
    const square = layout(1000, 1000, 90);
    expect(square.pageW).toBe(A4.width);
    expect(square.pageH).toBe(A4.height);
  });

  it("keeps the rotated width to height ratio", () => {
    expectRatioKept(1200, 1600, 90);
    expectRatioKept(1600, 1200, 270);
    expectRatioKept(1200, 1600, 180);
    expectRatioKept(100, 1000, 90);
  });
});

describe("layoutPage", () => {
  it("puts a portrait image on an A4 portrait page, full width and centred in y", () => {
    const l = layout(1200, 1600);
    expect(l.pageW).toBe(A4.width);
    expect(l.pageH).toBe(A4.height);
    expect(l.w).toBeCloseTo(A4.width, 6);
    expect(l.x).toBeCloseTo(0, 6);
    expect(l.y).toBeCloseTo((A4.height - l.h) / 2, 6);
    expect(l.y).toBeGreaterThan(0);
    expectRatioKept(1200, 1600);
  });

  it("puts a landscape image on an A4 landscape page, full height and centred in x", () => {
    const l = layout(1600, 1200);
    expect(l.pageW).toBe(841.89);
    expect(l.pageH).toBe(595.28);
    expect(l.h).toBeCloseTo(595.28, 6);
    expect(l.y).toBeCloseTo(0, 6);
    expect(l.x).toBeCloseTo((841.89 - l.w) / 2, 6);
    expect(l.x).toBeGreaterThan(0);
    expectRatioKept(1600, 1200);
  });

  it("puts a square image on a portrait page", () => {
    const l = layout(1000, 1000);
    expect(l.pageW).toBe(A4.width);
    expect(l.pageH).toBe(A4.height);
    expect(l.w).toBeCloseTo(A4.width, 6);
    expect(l.h).toBeCloseTo(A4.width, 6);
    expectRatioKept(1000, 1000);
  });

  it("gives a tall narrow image full height and centres it in x", () => {
    const l = layout(100, 1000);
    expect(l.pageH).toBe(A4.height);
    expect(l.h).toBeCloseTo(A4.height, 6);
    expect(l.x).toBeCloseTo((A4.width - l.w) / 2, 6);
    expect(l.x).toBeGreaterThan(0);
    expect(l.y).toBeCloseTo(0, 6);
    expectRatioKept(100, 1000);
  });

  it("fills the page at x = y = 0 for an exact A4-ratio image", () => {
    const l = layout(A4.width * 4, A4.height * 4);
    expect(l.x).toBeCloseTo(0, 6);
    expect(l.y).toBeCloseTo(0, 6);
    expect(l.w).toBeCloseTo(A4.width, 6);
    expect(l.h).toBeCloseTo(A4.height, 6);
    expectRatioKept(A4.width * 4, A4.height * 4);
  });
});

const MARGIN_VALUES = { none: 0, small: 24, large: 48 } as const;
const ROTATIONS: Rotation[] = [0, 90, 180, 270];
const SOURCES = [
  { name: "portrait", width: 1200, height: 1600 },
  { name: "landscape", width: 1600, height: 1200 },
];

function settingsWith(patch: Partial<PdfSettings>): PdfSettings {
  return { ...DEFAULT_PDF_SETTINGS, ...patch };
}

function place(
  width: number,
  height: number,
  rotation: Rotation,
  patch: Partial<PdfSettings>,
) {
  return layoutPage({ width, height, rotation }, settingsWith(patch));
}

describe("layoutPage with every setting combination", () => {
  for (const pageSize of PAGE_SIZES) {
    for (const orientation of ORIENTATIONS) {
      for (const margin of MARGINS) {
        for (const source of SOURCES) {
          for (const rotation of ROTATIONS) {
            const label = `${pageSize} ${orientation} ${margin} ${source.name} rotation ${rotation}`;
            it(`lays out ${label}`, () => {
              const m = MARGIN_VALUES[margin];
              const shape = rotatedSize(source.width, source.height, rotation);
              const l = place(source.width, source.height, rotation, {
                pageSize,
                orientation,
                margin,
              });

              let expectedW: number;
              let expectedH: number;
              if (pageSize === "fit") {
                const scale = 841.89 / Math.max(shape.width, shape.height);
                expectedW = shape.width * scale + 2 * m;
                expectedH = shape.height * scale + 2 * m;
              } else {
                const base =
                  pageSize === "a4"
                    ? { width: 595.28, height: 841.89 }
                    : { width: 612, height: 792 };
                const landscape =
                  orientation === "auto"
                    ? shape.width > shape.height
                    : orientation === "landscape";
                expectedW = landscape ? base.height : base.width;
                expectedH = landscape ? base.width : base.height;
              }
              expect(l.pageW).toBeCloseTo(expectedW, 6);
              expect(l.pageH).toBeCloseTo(expectedH, 6);

              expect(l.x).toBeGreaterThanOrEqual(m - 1e-6);
              expect(l.y).toBeGreaterThanOrEqual(m - 1e-6);
              expect(l.x + l.w).toBeLessThanOrEqual(l.pageW - m + 1e-6);
              expect(l.y + l.h).toBeLessThanOrEqual(l.pageH - m + 1e-6);

              expect(l.w / l.h).toBeCloseTo(shape.width / shape.height, 6);

              expect(l.x).toBeCloseTo(l.pageW - l.x - l.w, 6);
              expect(l.y).toBeCloseTo(l.pageH - l.y - l.h, 6);

              const touchesX = Math.abs(l.w - (l.pageW - 2 * m)) < 1e-6;
              const touchesY = Math.abs(l.h - (l.pageH - 2 * m)) < 1e-6;
              expect(touchesX || touchesY).toBe(true);
            });
          }
        }
      }
    }
  }
});

describe("layoutPage page sizes and orientation", () => {
  it("makes Letter exactly 612x792 in portrait and 792x612 in landscape", () => {
    const portrait = place(1200, 1600, 0, { pageSize: "letter" });
    expect(portrait.pageW).toBe(LETTER.width);
    expect(portrait.pageH).toBe(LETTER.height);
    expect(LETTER).toEqual({ width: 612, height: 792 });
    const landscape = place(1600, 1200, 0, { pageSize: "letter" });
    expect(landscape.pageW).toBe(792);
    expect(landscape.pageH).toBe(612);
  });

  it("puts a landscape image, or a portrait image rotated 90, on a portrait page when Portrait is forced", () => {
    for (const pageSize of ["a4", "letter"] as const) {
      const a = place(1600, 1200, 0, { pageSize, orientation: "portrait" });
      const b = place(1200, 1600, 90, { pageSize, orientation: "portrait" });
      for (const l of [a, b]) {
        expect(l.pageH).toBeGreaterThan(l.pageW);
      }
    }
  });

  it("puts a portrait image, or a landscape image rotated 90, on a landscape page when Landscape is forced", () => {
    for (const pageSize of ["a4", "letter"] as const) {
      const a = place(1200, 1600, 0, { pageSize, orientation: "landscape" });
      const b = place(1600, 1200, 90, { pageSize, orientation: "landscape" });
      for (const l of [a, b]) {
        expect(l.pageW).toBeGreaterThan(l.pageH);
      }
    }
  });

  it("keeps a square image portrait on Auto", () => {
    for (const pageSize of ["a4", "letter"] as const) {
      const l = place(1000, 1000, 0, { pageSize, orientation: "auto" });
      expect(l.pageH).toBeGreaterThan(l.pageW);
    }
  });
});

describe("layoutPage margins", () => {
  it("shrinks A4 portrait 1200x1600 by 24 on each side for a small margin", () => {
    const l = place(1200, 1600, 0, { margin: "small" });
    expect(l.w).toBeCloseTo(595.28 - 48, 6);
    expect(l.x).toBeCloseTo(24, 6);
  });

  it("shrinks A4 portrait 1200x1600 by 48 on each side for a large margin", () => {
    const l = place(1200, 1600, 0, { margin: "large" });
    expect(l.w).toBeCloseTo(595.28 - 96, 6);
    expect(l.x).toBeCloseTo(48, 6);
  });
});

describe("layoutPage fit to image", () => {
  it("makes the page the image when there is no margin", () => {
    const l = place(1200, 1600, 0, { pageSize: "fit" });
    expect(l.pageW).toBeCloseTo(631.4175, 6);
    expect(l.pageH).toBeCloseTo(841.89, 6);
    expect(l.x).toBe(0);
    expect(l.y).toBe(0);
    expect(l.w).toBeCloseTo(l.pageW, 6);
    expect(l.h).toBeCloseTo(l.pageH, 6);
  });

  it("adds the margin on every side and keeps the image long side", () => {
    const l = place(1200, 1600, 0, { pageSize: "fit", margin: "small" });
    expect(l.pageW).toBeCloseTo(631.4175 + 48, 6);
    expect(l.pageH).toBeCloseTo(841.89 + 48, 6);
    expect(l.x).toBe(24);
    expect(l.y).toBe(24);
    expect(l.h).toBeCloseTo(841.89, 6);
  });

  it("swaps the page shape at rotation 90", () => {
    const l = place(1200, 1600, 90, { pageSize: "fit" });
    expect(l.pageW).toBeCloseTo(841.89, 6);
    expect(l.pageH).toBeCloseTo(631.4175, 6);
  });

  it("ignores Portrait and Landscape", () => {
    const portrait = place(1600, 1200, 0, {
      pageSize: "fit",
      orientation: "portrait",
    });
    const landscape = place(1600, 1200, 0, {
      pageSize: "fit",
      orientation: "landscape",
    });
    const auto = place(1600, 1200, 0, { pageSize: "fit" });
    expect(portrait).toEqual(auto);
    expect(landscape).toEqual(auto);
    expect(auto.pageW).toBeCloseTo(841.89, 6);
    expect(auto.pageH).toBeCloseTo(631.4175, 6);
  });
});
