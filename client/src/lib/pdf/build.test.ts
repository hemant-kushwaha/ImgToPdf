import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import type { PreparedImage } from "@/lib/image/prepare";
import { buildPdf, type BuildDeps } from "./build";
import { DEFAULT_PDF_SETTINGS } from "./options";
import { TINY_JPEG } from "./tinyJpeg";
import { createWriter } from "./writer";

function image(id: string, width: number, height: number): PreparedImage {
  return {
    id,
    working: new Blob(["w"]),
    thumbUrl: `blob:${id}`,
    width,
    height,
    rotation: 0,
  };
}

const IMAGES = [
  image("a", 1200, 1600),
  image("b", 1600, 1200),
  image("c", 1200, 1600),
];

function makeDeps(overrides: Partial<BuildDeps> = {}): BuildDeps {
  return {
    encode: vi.fn(async () => TINY_JPEG),
    createWriter,
    release: vi.fn(),
    ...overrides,
  };
}

describe("buildPdf", () => {
  it("builds one page per image with the right page sizes", async () => {
    const blob = await buildPdf(
      IMAGES,
      DEFAULT_PDF_SETTINGS,
      () => {},
      makeDeps(),
    );

    expect(blob.type).toBe("application/pdf");
    const doc = await PDFDocument.load(await blob.arrayBuffer());
    expect(doc.getPageCount()).toBe(3);
    const sizes = doc.getPages().map((page) => page.getSize());
    expect(sizes[0].width).toBeCloseTo(595.28, 2);
    expect(sizes[0].height).toBeCloseTo(841.89, 2);
    expect(sizes[1].width).toBeCloseTo(841.89, 2);
    expect(sizes[1].height).toBeCloseTo(595.28, 2);
    expect(sizes[2].width).toBeCloseTo(595.28, 2);
    expect(sizes[2].height).toBeCloseTo(841.89, 2);
  });

  it("reports progress in order and encodes one page at a time in image order", async () => {
    const progress: Array<[number, number]> = [];
    const order: string[] = [];
    let inFlight = 0;
    let maxInFlight = 0;
    const encode = vi.fn(async (img: PreparedImage) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      order.push(img.id);
      await new Promise((resolve) => setTimeout(resolve, 1));
      inFlight -= 1;
      return TINY_JPEG;
    });

    await buildPdf(
      IMAGES,
      DEFAULT_PDF_SETTINGS,
      (page, total) => progress.push([page, total]),
      makeDeps({ encode }),
    );

    expect(progress).toEqual([
      [1, 3],
      [2, 3],
      [3, 3],
    ]);
    expect(order).toEqual(["a", "b", "c"]);
    expect(maxInFlight).toBe(1);
    expect(encode).toHaveBeenCalledWith(IMAGES[0], "medium");
  });

  it("calls release once after success", async () => {
    const deps = makeDeps();
    await buildPdf(IMAGES, DEFAULT_PDF_SETTINGS, () => {}, deps);
    expect(deps.release).toHaveBeenCalledTimes(1);
  });

  it("rejects on an encoder error and still calls release", async () => {
    const deps = makeDeps({
      encode: vi.fn(async () => {
        throw new Error("encode failed");
      }),
    });

    await expect(
      buildPdf(IMAGES, DEFAULT_PDF_SETTINGS, () => {}, deps),
    ).rejects.toThrow("encode failed");
    expect(deps.release).toHaveBeenCalledTimes(1);
  });

  it("rejects on an empty list", async () => {
    await expect(
      buildPdf([], DEFAULT_PDF_SETTINGS, () => {}, makeDeps()),
    ).rejects.toThrow();
  });
});
