import { describe, expect, it } from "vitest";
import { A4, layoutPage } from "./layout";
import { DEFAULT_PDF_SETTINGS } from "./options";

function layout(width: number, height: number) {
  return layoutPage({ width, height }, DEFAULT_PDF_SETTINGS);
}

function expectRatioKept(width: number, height: number) {
  const l = layout(width, height);
  expect(l.w / l.h).toBeCloseTo(width / height, 6);
}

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
