import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_PDF_SETTINGS,
  MARGINS,
  ORIENTATIONS,
  PAGE_SIZES,
  QUALITIES,
  type PdfSettings,
} from "./pdf/options";
import { loadSettings, saveSettings, SETTINGS_KEY } from "./settings";

const CHOSEN: PdfSettings = {
  pageSize: "letter",
  orientation: "landscape",
  margin: "large",
  quality: "high",
};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("loadSettings", () => {
  it("gives the defaults when the key is missing", () => {
    expect(loadSettings()).toEqual(DEFAULT_PDF_SETTINGS);
  });

  it("reads back a valid stored object", () => {
    saveSettings(CHOSEN);
    expect(loadSettings()).toEqual(CHOSEN);
  });

  it("reads back each non-default value", () => {
    for (const pageSize of PAGE_SIZES) {
      saveSettings({ ...DEFAULT_PDF_SETTINGS, pageSize });
      expect(loadSettings().pageSize).toBe(pageSize);
    }
    for (const orientation of ORIENTATIONS) {
      saveSettings({ ...DEFAULT_PDF_SETTINGS, orientation });
      expect(loadSettings().orientation).toBe(orientation);
    }
    for (const margin of MARGINS) {
      saveSettings({ ...DEFAULT_PDF_SETTINGS, margin });
      expect(loadSettings().margin).toBe(margin);
    }
    for (const quality of QUALITIES) {
      saveSettings({ ...DEFAULT_PDF_SETTINGS, quality });
      expect(loadSettings().quality).toBe(quality);
    }
  });

  it("gives the defaults for invalid JSON", () => {
    localStorage.setItem(SETTINGS_KEY, "{not json");
    expect(loadSettings()).toEqual(DEFAULT_PDF_SETTINGS);
  });

  it("gives the defaults for null, a number, an array and a string", () => {
    for (const stored of ["null", "42", "[1,2]", '"letter"']) {
      localStorage.setItem(SETTINGS_KEY, stored);
      expect(loadSettings()).toEqual(DEFAULT_PDF_SETTINGS);
    }
  });

  it("falls back for one bad field alone and keeps the other fields", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ ...CHOSEN, quality: "ultra" }),
    );
    expect(loadSettings()).toEqual({
      ...CHOSEN,
      quality: DEFAULT_PDF_SETTINGS.quality,
    });
  });

  it("falls back for a missing field and keeps the others", () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ pageSize: "fit" }));
    expect(loadSettings()).toEqual({
      ...DEFAULT_PDF_SETTINGS,
      pageSize: "fit",
    });
  });

  it("drops unknown extra keys", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ ...CHOSEN, fileName: "secret", extra: 1 }),
    );
    expect(loadSettings()).toEqual(CHOSEN);
    expect(Object.keys(loadSettings()).sort()).toEqual([
      "margin",
      "orientation",
      "pageSize",
      "quality",
    ]);
  });

  it("gives the defaults when getItem throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(loadSettings()).toEqual(DEFAULT_PDF_SETTINGS);
  });
});

describe("saveSettings", () => {
  it("does not throw when setItem throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => saveSettings(CHOSEN)).not.toThrow();
  });

  it("writes JSON under the versioned key", () => {
    saveSettings(CHOSEN);
    expect(SETTINGS_KEY).toBe("imagetopdf.settings.v1");
    expect(
      JSON.parse(localStorage.getItem("imagetopdf.settings.v1") ?? ""),
    ).toEqual(CHOSEN);
  });
});
