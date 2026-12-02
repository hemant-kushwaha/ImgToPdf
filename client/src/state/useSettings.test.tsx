import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_PDF_SETTINGS } from "@/lib/pdf/options";
import { SETTINGS_KEY } from "@/lib/settings";
import { useSettings } from "./useSettings";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function Probe() {
  const { settings } = useSettings();
  return (
    <p>
      {settings.pageSize}-{settings.margin}
    </p>
  );
}

describe("useSettings", () => {
  it("starts from the stored settings", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ ...DEFAULT_PDF_SETTINGS, pageSize: "letter" }),
    );
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual({
      ...DEFAULT_PDF_SETTINGS,
      pageSize: "letter",
    });
  });

  it("merges a patch on update, re-renders and writes to localStorage", () => {
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual(DEFAULT_PDF_SETTINGS);

    act(() => result.current.update({ margin: "large" }));
    act(() => result.current.update({ quality: "small" }));

    const expected = {
      ...DEFAULT_PDF_SETTINGS,
      margin: "large",
      quality: "small",
    };
    expect(result.current.settings).toEqual(expected);
    expect(JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "")).toEqual(
      expected,
    );
  });

  it("gives the defaults for corrupt storage", () => {
    localStorage.setItem(SETTINGS_KEY, "{broken");
    const { result } = renderHook(() => useSettings());
    expect(result.current.settings).toEqual(DEFAULT_PDF_SETTINGS);
  });

  it("renders the defaults on the server even when storage holds Letter and Large", () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        ...DEFAULT_PDF_SETTINGS,
        pageSize: "letter",
        margin: "large",
      }),
    );
    const html = renderToString(<Probe />);
    expect(html).toContain("a4");
    expect(html).toContain("none");
    expect(html).not.toContain("letter");
    expect(html).not.toContain("large");
  });

  it("keeps the choice in memory when storage cannot be written", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    const { result } = renderHook(() => useSettings());
    act(() => result.current.update({ pageSize: "fit" }));
    expect(result.current.settings.pageSize).toBe("fit");
  });
});
