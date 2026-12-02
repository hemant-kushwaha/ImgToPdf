import { describe, expect, it } from "vitest";
import { detectType, readHeader } from "./detect";

function ascii(value: string): number[] {
  return Array.from(value, (c) => c.charCodeAt(0));
}

function bytes(...parts: number[][]): Uint8Array {
  return new Uint8Array(parts.flat());
}

const pad = (n: number) => new Array<number>(n).fill(0);

describe("detectType", () => {
  it("recognises JPEG headers", () => {
    expect(detectType(bytes([0xff, 0xd8, 0xff, 0xe0], pad(12)))).toBe("jpeg");
    expect(detectType(bytes([0xff, 0xd8, 0xff, 0xe1], pad(12)))).toBe("jpeg");
  });

  it("recognises the PNG signature", () => {
    expect(
      detectType(
        bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], pad(8)),
      ),
    ).toBe("png");
  });

  it("recognises WEBP", () => {
    expect(
      detectType(
        bytes(ascii("RIFF"), [1, 2, 3, 4], ascii("WEBP"), ascii("VP8 ")),
      ),
    ).toBe("webp");
  });

  it("recognises HEIC brands", () => {
    for (const brand of ["heic", "heix", "mif1"]) {
      expect(
        detectType(bytes([0, 0, 0, 24], ascii("ftyp"), ascii(brand), pad(4))),
      ).toBe("heic");
    }
  });

  it("treats everything else as unknown", () => {
    expect(detectType(bytes(ascii("GIF89a"), pad(10)))).toBe("unknown");
    expect(
      detectType(bytes(ascii("RIFF"), [1, 2, 3, 4], ascii("WAVE"), pad(4))),
    ).toBe("unknown");
    expect(
      detectType(bytes([0, 0, 0, 24], ascii("ftyp"), ascii("avif"), pad(4))),
    ).toBe("unknown");
    expect(
      detectType(bytes([0, 0, 0, 24], ascii("ftyp"), ascii("isom"), pad(4))),
    ).toBe("unknown");
    expect(detectType(new Uint8Array([]))).toBe("unknown");
    expect(detectType(new Uint8Array([0xff, 0xd8, 0xff]))).toBe("unknown");
  });
});

describe("readHeader", () => {
  it("returns only the first 16 bytes of a longer Blob", async () => {
    const data = new Uint8Array(100).map((_, i) => i);
    const header = await readHeader(new Blob([data]));
    expect(header.length).toBe(16);
    expect(Array.from(header)).toEqual(Array.from(data.slice(0, 16)));
  });
});
