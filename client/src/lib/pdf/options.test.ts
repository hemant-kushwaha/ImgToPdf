import { describe, expect, it } from "vitest";
import { WORKING_MAX } from "@/lib/image/prepare";
import { DEFAULT_PDF_SETTINGS, QUALITIES, QUALITY_PRESETS } from "./options";

describe("QUALITY_PRESETS", () => {
  it("has exactly one entry per quality and no extra keys", () => {
    expect(Object.keys(QUALITY_PRESETS).sort()).toEqual([...QUALITIES].sort());
  });

  it("never asks for more pixels than the working copy has", () => {
    for (const quality of QUALITIES) {
      const { maxLong } = QUALITY_PRESETS[quality];
      expect(Number.isInteger(maxLong)).toBe(true);
      expect(maxLong).toBeGreaterThan(0);
      expect(maxLong).toBeLessThanOrEqual(WORKING_MAX);
    }
  });

  it("makes maxLong strictly decrease from high to medium to small", () => {
    expect(QUALITY_PRESETS.high.maxLong).toBeGreaterThan(
      QUALITY_PRESETS.medium.maxLong,
    );
    expect(QUALITY_PRESETS.medium.maxLong).toBeGreaterThan(
      QUALITY_PRESETS.small.maxLong,
    );
  });

  it("keeps every jpegQuality in (0, 1] and strictly decreasing", () => {
    for (const quality of QUALITIES) {
      const { jpegQuality } = QUALITY_PRESETS[quality];
      expect(jpegQuality).toBeGreaterThan(0);
      expect(jpegQuality).toBeLessThanOrEqual(1);
    }
    expect(QUALITY_PRESETS.high.jpegQuality).toBeGreaterThan(
      QUALITY_PRESETS.medium.jpegQuality,
    );
    expect(QUALITY_PRESETS.medium.jpegQuality).toBeGreaterThan(
      QUALITY_PRESETS.small.jpegQuality,
    );
  });
});

describe("DEFAULT_PDF_SETTINGS", () => {
  it("defaults to medium quality (D-040)", () => {
    expect(DEFAULT_PDF_SETTINGS.quality).toBe("medium");
  });
});
