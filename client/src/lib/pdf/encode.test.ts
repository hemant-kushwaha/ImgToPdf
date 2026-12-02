import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PreparedImage, Rotation } from "@/lib/image/prepare";
import { encodePage, releaseEncoder } from "./encode";

const BYTES = new Uint8Array([1, 2, 3, 4, 5]);

function image(rotation: Rotation = 0): PreparedImage {
  return {
    id: "a",
    working: new Blob(["w"]),
    thumbUrl: "blob:thumb",
    width: 100,
    height: 100,
    rotation,
  };
}

const ctx = {
  fillStyle: "",
  fillRect: vi.fn(),
  drawImage: vi.fn(),
  translate: vi.fn(),
  rotate: vi.fn(),
};
const close = vi.fn();
const createImageBitmapMock = vi.fn();
let toBlobSpy: ReturnType<typeof vi.spyOn>;
let canvases: HTMLCanvasElement[];

function stubBitmap(width: number, height: number) {
  createImageBitmapMock.mockResolvedValue({ width, height, close });
}

beforeEach(() => {
  ctx.fillRect.mockReset();
  ctx.drawImage.mockReset();
  ctx.translate.mockReset();
  ctx.rotate.mockReset();
  close.mockReset();
  createImageBitmapMock.mockReset();
  canvases = [];
  vi.stubGlobal("createImageBitmap", createImageBitmapMock);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    function (this: HTMLCanvasElement) {
      canvases.push(this);
      return ctx as unknown as CanvasRenderingContext2D;
    } as never,
  );
  toBlobSpy = vi
    .spyOn(HTMLCanvasElement.prototype, "toBlob")
    .mockImplementation((callback: BlobCallback) => {
      callback(new Blob([BYTES], { type: "image/jpeg" }));
    });
});

afterEach(() => {
  releaseEncoder();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("encodePage", () => {
  it("draws a 2400x1800 working copy at 1600x1200 for medium", async () => {
    stubBitmap(2400, 1800);
    await encodePage(image(), "medium");

    expect(canvases[0].width).toBe(1600);
    expect(canvases[0].height).toBe(1200);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 1600, 1200);
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      1600,
      1200,
    );
  });

  it("draws a 4000x3000 working copy at 2400x1800 and JPEG 0.85 for high", async () => {
    stubBitmap(4000, 3000);
    await encodePage(image(), "high");

    expect(canvases[0].width).toBe(2400);
    expect(canvases[0].height).toBe(1800);
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      2400,
      1800,
    );
    expect(toBlobSpy).toHaveBeenCalledWith(
      expect.any(Function),
      "image/jpeg",
      0.85,
    );
  });

  it("draws a 2400x1800 working copy at 1200x900 and JPEG 0.6 for small", async () => {
    stubBitmap(2400, 1800);
    await encodePage(image(), "small");

    expect(canvases[0].width).toBe(1200);
    expect(canvases[0].height).toBe(900);
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      1200,
      900,
    );
    expect(toBlobSpy).toHaveBeenCalledWith(
      expect.any(Function),
      "image/jpeg",
      0.6,
    );
  });

  it("at rotation 0 neither translate nor rotate is called", async () => {
    stubBitmap(2400, 1800);
    await encodePage(image(0), "medium");

    expect(ctx.translate).not.toHaveBeenCalled();
    expect(ctx.rotate).not.toHaveBeenCalled();
  });

  it("at 90 draws a 2400x1800 copy rotated into a 1200x1600 canvas", async () => {
    stubBitmap(2400, 1800);
    await encodePage(image(90), "medium");

    expect(canvases[0].width).toBe(1200);
    expect(canvases[0].height).toBe(1600);
    expect(ctx.translate).toHaveBeenCalledWith(600, 800);
    expect(ctx.rotate).toHaveBeenCalledTimes(1);
    expect(ctx.rotate.mock.calls[0][0]).toBeCloseTo(Math.PI / 2, 10);
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      -800,
      -600,
      1600,
      1200,
    );
  });

  it("at 270 rotates by 3*PI/2 with the swapped canvas", async () => {
    stubBitmap(2400, 1800);
    await encodePage(image(270), "medium");

    expect(canvases[0].width).toBe(1200);
    expect(canvases[0].height).toBe(1600);
    expect(ctx.translate).toHaveBeenCalledWith(600, 800);
    expect(ctx.rotate.mock.calls[0][0]).toBeCloseTo((3 * Math.PI) / 2, 10);
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      -800,
      -600,
      1600,
      1200,
    );
  });

  it("at 180 keeps the canvas size and rotates by PI", async () => {
    stubBitmap(2400, 1800);
    await encodePage(image(180), "medium");

    expect(canvases[0].width).toBe(1600);
    expect(canvases[0].height).toBe(1200);
    expect(ctx.translate).toHaveBeenCalledWith(800, 600);
    expect(ctx.rotate.mock.calls[0][0]).toBeCloseTo(Math.PI, 10);
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      -800,
      -600,
      1600,
      1200,
    );
  });

  it("fills the whole canvas white when rotated", async () => {
    stubBitmap(2400, 1800);
    await encodePage(image(90), "medium");

    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 1200, 1600);
  });

  it("does not upscale a smaller image", async () => {
    stubBitmap(800, 600);
    await encodePage(image(), "medium");

    expect(canvases[0].width).toBe(800);
    expect(canvases[0].height).toBe(600);
    expect(ctx.drawImage).toHaveBeenCalledWith(
      expect.anything(),
      0,
      0,
      800,
      600,
    );
  });

  it("asks for a JPEG at the medium quality", async () => {
    stubBitmap(800, 600);
    await encodePage(image(), "medium");

    expect(toBlobSpy).toHaveBeenCalledWith(
      expect.any(Function),
      "image/jpeg",
      0.75,
    );
  });

  it("closes the bitmap and returns the blob bytes", async () => {
    stubBitmap(800, 600);
    const bytes = await encodePage(image(), "medium");

    expect(close).toHaveBeenCalledTimes(1);
    expect(Array.from(bytes)).toEqual(Array.from(BYTES));
  });

  it("closes the bitmap when encoding fails", async () => {
    stubBitmap(800, 600);
    toBlobSpy.mockImplementation((callback: BlobCallback) => callback(null));

    await expect(encodePage(image(), "medium")).rejects.toThrow();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it("reuses one canvas across calls and releaseEncoder sets it to 0x0", async () => {
    stubBitmap(800, 600);
    await encodePage(image(), "medium");
    await encodePage(image(), "small");

    expect(canvases).toHaveLength(2);
    expect(canvases[0]).toBe(canvases[1]);
    expect(canvases[0].width).toBe(800);

    releaseEncoder();

    expect(canvases[0].width).toBe(0);
    expect(canvases[0].height).toBe(0);
  });
});
