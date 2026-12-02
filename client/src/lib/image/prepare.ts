import { newId } from "./newId";

export type Rotation = 0 | 90 | 180 | 270;

export type PreparedImage = {
  id: string;
  working: Blob;
  thumbUrl: string;
  width: number;
  height: number;
  rotation: Rotation;
};

export const WORKING_MAX = 2400;
export const THUMB_MAX = 320;

export function fitWithin(
  w: number,
  h: number,
  maxLong: number,
): { width: number; height: number } {
  const long = Math.max(w, h);
  if (long <= maxLong) {
    return {
      width: Math.max(1, Math.round(w)),
      height: Math.max(1, Math.round(h)),
    };
  }
  const scale = maxLong / long;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
  };
}

function toBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
      type,
      quality,
    );
  });
}

export async function prepareImage(file: File): Promise<PreparedImage> {
  const canvas = document.createElement("canvas");
  const thumbCanvas = document.createElement("canvas");
  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const size = fitWithin(bitmap.width, bitmap.height, WORKING_MAX);
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No canvas context");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size.width, size.height);
    ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    const working = await toBlob(canvas, "image/jpeg", 0.92);

    const thumbSize = fitWithin(size.width, size.height, THUMB_MAX);
    thumbCanvas.width = thumbSize.width;
    thumbCanvas.height = thumbSize.height;
    const thumbCtx = thumbCanvas.getContext("2d");
    if (!thumbCtx) throw new Error("No canvas context");
    thumbCtx.drawImage(canvas, 0, 0, thumbSize.width, thumbSize.height);
    const thumb = await toBlob(thumbCanvas, "image/jpeg", 0.8);

    return {
      id: newId(),
      working,
      thumbUrl: URL.createObjectURL(thumb),
      width: size.width,
      height: size.height,
      rotation: 0,
    };
  } finally {
    bitmap?.close();
    canvas.width = 0;
    canvas.height = 0;
    thumbCanvas.width = 0;
    thumbCanvas.height = 0;
  }
}
