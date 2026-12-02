import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fitWithin, prepareImage, THUMB_MAX, WORKING_MAX } from "./prepare";

const ctx = {
  fillStyle: "",
  fillRect: vi.fn(),
  drawImage: vi.fn(),
};
const close = vi.fn();
const createImageBitmapMock = vi.fn();
const createObjectURL = vi.fn();
const originalCreateObjectURL = URL.createObjectURL;
let toBlobSpy: ReturnType<typeof vi.spyOn>;
let getContextSpy: ReturnType<typeof vi.spyOn>;
let canvases: HTMLCanvasElement[];

function stubBitmap(width: number, height: number) {
  createImageBitmapMock.mockResolvedValue({ width, height, close });
}

function file(): File {
  return new File(["x"], "photo.jpg", { type: "image/jpeg" });
}

beforeEach(() => {
  ctx.fillRect.mockReset();
  ctx.drawImage.mockReset();
  close.mockReset();
  createImageBitmapMock.mockReset();
  createObjectURL.mockReset();
  createObjectURL.mockImplementation(() => "blob:thumb");
  URL.createObjectURL = createObjectURL;
  canvases = [];
  const realCreateElement = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation(((
    tag: string,
    options?: ElementCreationOptions,
  ) => {
    const element = realCreateElement(tag, options);
    if (tag === "canvas") canvases.push(element as HTMLCanvasElement);
    return element;
  }) as typeof document.createElement);
  vi.stubGlobal("createImageBitmap", createImageBitmapMock);
  getContextSpy = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockImplementation((() => ctx) as never);
  toBlobSpy = vi
    .spyOn(HTMLCanvasElement.prototype, "toBlob")
    .mockImplementation((callback: BlobCallback) => {
      callback(new Blob(["jpeg"], { type: "image/jpeg" }));
    });
});

afterEach(() => {
  URL.createObjectURL = originalCreateObjectURL;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("prepareImage", () => {
  it("makes a WORKING_MAX-wide 4:3 JPEG working copy at 0.92, a small thumbnail and rotation 0", async () => {
    // A 4:3 bitmap twice as wide as WORKING_MAX, so the expected size follows WORKING_MAX.
    const expectedWidth = WORKING_MAX;
    const expectedHeight = Math.round(WORKING_MAX * 0.75);
    stubBitmap(WORKING_MAX * 2, Math.round(WORKING_MAX * 1.5));
    const fillStyles: string[] = [];
    ctx.fillRect.mockImplementation(() => {
      fillStyles.push(ctx.fillStyle);
    });
    const prepared = await prepareImage(file());

    expect(fillStyles).toEqual(["#ffffff"]);
    expect(prepared.width).toBe(expectedWidth);
    expect(prepared.height).toBe(expectedHeight);
    expect(prepared.rotation).toBe(0);
    expect(prepared.working.type).toBe("image/jpeg");
    expect(prepared.thumbUrl).toBe("blob:thumb");
    expect(ctx.fillRect).toHaveBeenCalledWith(
      0,
      0,
      expectedWidth,
      expectedHeight,
    );
    expect(ctx.drawImage).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      0,
      0,
      expectedWidth,
      expectedHeight,
    );
    expect(toBlobSpy).toHaveBeenNthCalledWith(
      1,
      expect.any(Function),
      "image/jpeg",
      0.92,
    );

    const thumbCall = ctx.drawImage.mock.calls[1];
    expect(thumbCall[3]).toBeLessThanOrEqual(THUMB_MAX);
    expect(thumbCall[4]).toBeLessThanOrEqual(THUMB_MAX);
    expect(Math.max(thumbCall[3], thumbCall[4])).toBe(THUMB_MAX);
  });

  it("closes the bitmap once and sets both canvases to 0x0 on success", async () => {
    stubBitmap(4000, 3000);
    await prepareImage(file());

    expect(close).toHaveBeenCalledTimes(1);
    expect(canvases).toHaveLength(2);
    for (const canvas of canvases) {
      expect(canvas.width).toBe(0);
      expect(canvas.height).toBe(0);
    }
  });

  it("rejects, closes the bitmap and zeroes both canvases when toBlob returns null", async () => {
    stubBitmap(4000, 3000);
    toBlobSpy.mockImplementation((callback: BlobCallback) => callback(null));

    await expect(prepareImage(file())).rejects.toThrow();
    expect(close).toHaveBeenCalledTimes(1);
    expect(canvases).toHaveLength(2);
    for (const canvas of canvases) {
      expect(canvas.width).toBe(0);
      expect(canvas.height).toBe(0);
    }
  });

  it("rejects and zeroes both canvases when getContext returns null", async () => {
    stubBitmap(4000, 3000);
    getContextSpy.mockImplementation((() => null) as never);

    await expect(prepareImage(file())).rejects.toThrow();
    expect(close).toHaveBeenCalledTimes(1);
    expect(canvases).toHaveLength(2);
    for (const canvas of canvases) {
      expect(canvas.width).toBe(0);
      expect(canvas.height).toBe(0);
    }
  });

  it("rejects and zeroes both canvases when createImageBitmap rejects", async () => {
    createImageBitmapMock.mockRejectedValue(new Error("decode failed"));

    await expect(prepareImage(file())).rejects.toThrow("decode failed");
    expect(close).not.toHaveBeenCalled();
    expect(canvases).toHaveLength(2);
    for (const canvas of canvases) {
      expect(canvas.width).toBe(0);
      expect(canvas.height).toBe(0);
    }
  });
});

describe("fitWithin", () => {
  it("scales a large landscape image so the width equals the max", () => {
    expect(fitWithin(4000, 3000, 2400)).toEqual({ width: 2400, height: 1800 });
    expect(fitWithin(5000, 3333, 2400)).toEqual({ width: 2400, height: 1600 });
  });

  it("scales a large portrait image so the height equals the max", () => {
    expect(fitWithin(3000, 4000, 2400)).toEqual({ width: 1800, height: 2400 });
  });

  it("handles squares and never upscales", () => {
    expect(fitWithin(5000, 5000, 2400)).toEqual({ width: 2400, height: 2400 });
    expect(fitWithin(800, 600, 2400)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(2400, 100, 2400)).toEqual({ width: 2400, height: 100 });
  });

  it("never returns less than 1 px", () => {
    expect(fitWithin(100000, 10, 2400)).toEqual({ width: 2400, height: 1 });
    expect(fitWithin(10, 100000, 2400)).toEqual({ width: 1, height: 2400 });
  });
});
