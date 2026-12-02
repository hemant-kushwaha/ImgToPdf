import { describe, expect, it } from "vitest";
import { cleanFileName, defaultFileName } from "./filename";

describe("defaultFileName", () => {
  it("pads the month and day and uses local time", () => {
    expect(defaultFileName(new Date(2026, 0, 5, 23, 59))).toBe(
      "document-2026-01-05",
    );
  });

  it("does not pad two-digit values", () => {
    expect(defaultFileName(new Date(2026, 11, 25))).toBe("document-2026-12-25");
  });
});

describe("cleanFileName", () => {
  it("keeps a plain name and adds .pdf", () => {
    expect(cleanFileName("holiday")).toBe("holiday.pdf");
  });

  it("does not double .pdf or .PDF", () => {
    expect(cleanFileName("holiday.pdf")).toBe("holiday.pdf");
    expect(cleanFileName("holiday.PDF")).toBe("holiday.pdf");
  });

  it('strips / \\ : * ? " < > |', () => {
    expect(cleanFileName('a/b\\c:d*e?f"g<h>i|j')).toBe("abcdefghij.pdf");
  });

  it("strips control characters", () => {
    expect(cleanFileName("a\u0000b\u001fc\u007fd\ne")).toBe("abcde.pdf");
  });

  it("trims and collapses spaces", () => {
    expect(cleanFileName("   my    big   file  ")).toBe("my big file.pdf");
  });

  it("strips leading dots", () => {
    expect(cleanFileName("...hidden")).toBe("hidden.pdf");
  });

  it("caps the length at 100 characters", () => {
    const result = cleanFileName("x".repeat(300));
    expect(result).toBe(`${"x".repeat(100)}.pdf`);
  });

  it("turns empty or whitespace-only input into document.pdf", () => {
    expect(cleanFileName("")).toBe("document.pdf");
    expect(cleanFileName("   ")).toBe("document.pdf");
    expect(cleanFileName("/:*?")).toBe("document.pdf");
    expect(cleanFileName(".pdf")).toBe("document.pdf");
  });
});
