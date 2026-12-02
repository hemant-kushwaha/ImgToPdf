import { afterEach, describe, expect, it, vi } from "vitest";
import {
  UMAMI_SCRIPT_SRC,
  trackPdfCreated,
  umamiScriptProps,
} from "./analytics";

afterEach(() => {
  delete window.umami;
});

describe("trackPdfCreated", () => {
  it("does not throw when Umami is not loaded", () => {
    expect(window.umami).toBeUndefined();
    expect(() => trackPdfCreated()).not.toThrow();
  });

  it("calls track once with only the event name", () => {
    const track = vi.fn();
    window.umami = { track };
    trackPdfCreated();
    expect(track).toHaveBeenCalledTimes(1);
    expect(track.mock.calls[0]).toEqual(["pdf_created"]);
  });

  it("does not throw when track throws", () => {
    window.umami = {
      track: () => {
        throw new Error("blocked");
      },
    };
    expect(() => trackPdfCreated()).not.toThrow();
  });
});

describe("umamiScriptProps", () => {
  it("returns null for undefined and an empty id", () => {
    expect(umamiScriptProps(undefined)).toBeNull();
    expect(umamiScriptProps("")).toBeNull();
  });

  it("returns the Umami Cloud script and the website id", () => {
    expect(umamiScriptProps("abc-123")).toEqual({
      src: "https://cloud.umami.is/script.js",
      "data-website-id": "abc-123",
    });
    expect(UMAMI_SCRIPT_SRC).toBe("https://cloud.umami.is/script.js");
  });
});
