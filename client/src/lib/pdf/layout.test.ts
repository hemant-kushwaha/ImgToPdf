import { describe, expect, it } from "vitest";
import type { Rotation } from "@/lib/image/prepare";
import { A4, layoutPage, rotatedSize } from "./layout";
import { DEFAULT_PDF_SETTINGS } from "./options";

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
