import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import type { PreparedImage, Rotation } from "@/lib/image/prepare";
import { MAX_IMAGES } from "@/state/images";
import { BuildCancelledError, buildPdf, type BuildDeps } from "./build";
import { DEFAULT_PDF_SETTINGS } from "./options";
import { TINY_JPEG } from "./__fixtures__/tinyJpeg";
import { createWriter } from "./writer";

function image(
  id: string,
  width: number,
  height: number,
  rotation: Rotation = 0,
): PreparedImage {
  return {
    id,
    working: new Blob(["w"]),
    thumbUrl: `blob:${id}`,
    width,
    height,
    rotation,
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

  it("turns a rotated portrait image into a landscape page at its position", async () => {
    const rotated = [
      image("a", 1200, 1600),
      image("b", 1200, 1600, 90),
      image("c", 1200, 1600),
    ];
    const deps = makeDeps();
    const blob = await buildPdf(rotated, DEFAULT_PDF_SETTINGS, () => {}, deps);

    const doc = await PDFDocument.load(await blob.arrayBuffer());
    const sizes = doc.getPages().map((page) => page.getSize());
    expect(sizes.map((size) => size.width > size.height)).toEqual([
      false,
      true,
      false,
    ]);
    expect(sizes[1].width).toBeCloseTo(841.89, 2);
    expect(sizes[1].height).toBeCloseTo(595.28, 2);
    expect(deps.encode).toHaveBeenCalledWith(rotated[1], "medium");
    expect(vi.mocked(deps.encode).mock.calls[1][0].rotation).toBe(90);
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

  it("stops before the next page when isCurrent turns false and releases once", async () => {
    const deps = makeDeps();
    let current = true;
    const onProgress = vi.fn((page: number) => {
      if (page === 1) current = false;
    });

    await expect(
      buildPdf(IMAGES, DEFAULT_PDF_SETTINGS, onProgress, deps, () => current),
    ).rejects.toBeInstanceOf(BuildCancelledError);

    expect(deps.encode).toHaveBeenCalledTimes(1);
    expect(deps.encode).toHaveBeenCalledWith(IMAGES[0], "medium");
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(deps.release).toHaveBeenCalledTimes(1);
  });

  it("does not encode anything when it is already cancelled", async () => {
    const deps = makeDeps();

    await expect(
      buildPdf(
        IMAGES,
        DEFAULT_PDF_SETTINGS,
        () => {},
        deps,
        () => false,
      ),
    ).rejects.toBeInstanceOf(BuildCancelledError);

    expect(deps.encode).not.toHaveBeenCalled();
    expect(deps.release).toHaveBeenCalledTimes(1);
  });

  it("makes every page 792x612 for Letter, Landscape and a small margin", async () => {
    const blob = await buildPdf(
      IMAGES,
      {
        ...DEFAULT_PDF_SETTINGS,
        pageSize: "letter",
        orientation: "landscape",
        margin: "small",
      },
      () => {},
      makeDeps(),
    );

    const doc = await PDFDocument.load(await blob.arrayBuffer());
    expect(doc.getPageCount()).toBe(3);
    for (const page of doc.getPages()) {
      const { width, height } = page.getSize();
      expect(width).toBeCloseTo(792, 2);
      expect(height).toBeCloseTo(612, 2);
    }
  });

  it("gives a different page size per image shape for Fit to image", async () => {
    const blob = await buildPdf(
      IMAGES,
      { ...DEFAULT_PDF_SETTINGS, pageSize: "fit" },
      () => {},
      makeDeps(),
    );

    const doc = await PDFDocument.load(await blob.arrayBuffer());
    const sizes = doc.getPages().map((page) => page.getSize());
    expect(sizes[0].width).toBeCloseTo(631.4175, 2);
    expect(sizes[0].height).toBeCloseTo(841.89, 2);
    expect(sizes[1].width).toBeCloseTo(841.89, 2);
    expect(sizes[1].height).toBeCloseTo(631.4175, 2);
    expect(sizes[2].width).toBeCloseTo(sizes[0].width, 2);
  });

  it("passes the high and small quality to encode", async () => {
    for (const quality of ["high", "small"] as const) {
      const deps = makeDeps();
      await buildPdf(
        IMAGES,
        { ...DEFAULT_PDF_SETTINGS, quality },
        () => {},
        deps,
      );
      expect(deps.encode).toHaveBeenCalledTimes(3);
      for (const call of vi.mocked(deps.encode).mock.calls) {
        expect(call[1]).toBe(quality);
      }
    }
  });

  it("builds the release size of MAX_IMAGES pages with one encode at a time", async () => {
    const many = Array.from({ length: MAX_IMAGES }, (_, index) =>
      image(`img-${index}`, 1200, 1600),
    );
    const progress: Array<[number, number]> = [];
    let inFlight = 0;
    let maxInFlight = 0;
    const encode = vi.fn(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await Promise.resolve();
      inFlight -= 1;
      return TINY_JPEG;
    });
    const deps = makeDeps({ encode });

    const blob = await buildPdf(
      many,
      DEFAULT_PDF_SETTINGS,
      (page, total) => progress.push([page, total]),
      deps,
    );

    const doc = await PDFDocument.load(await blob.arrayBuffer());
    expect(doc.getPageCount()).toBe(MAX_IMAGES);
    expect(encode).toHaveBeenCalledTimes(MAX_IMAGES);
    expect(maxInFlight).toBe(1);
    expect(progress[progress.length - 1]).toEqual([MAX_IMAGES, MAX_IMAGES]);
    expect(deps.release).toHaveBeenCalledTimes(1);
  });

  it("rejects on an empty list", async () => {
    await expect(
      buildPdf([], DEFAULT_PDF_SETTINGS, () => {}, makeDeps()),
    ).rejects.toThrow();
  });
});
