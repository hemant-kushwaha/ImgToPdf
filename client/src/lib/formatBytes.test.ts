import { describe, expect, it } from "vitest";
import { formatBytes } from "./formatBytes";

describe("formatBytes", () => {
  it("shows bytes below 1024", () => {
    expect(formatBytes(500)).toBe("500 B");
  });

  it("shows whole kilobytes", () => {
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("2 KB");
  });

  it("switches to megabytes when the kilobytes would round up to 1024", () => {
    expect(formatBytes(1048575)).toBe("1.0 MB");
    expect(formatBytes(1047500)).toBe("1023 KB");
  });

  it("shows megabytes with one decimal", () => {
    expect(formatBytes(1048576)).toBe("1.0 MB");
    expect(formatBytes(5.5 * 1024 * 1024)).toBe("5.5 MB");
  });
});
