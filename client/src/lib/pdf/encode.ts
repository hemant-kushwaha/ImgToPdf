import { fitWithin, type PreparedImage } from "@/lib/image/prepare";
import { rotatedSize } from "./layout";
import { QUALITY_PRESETS, type Quality } from "./options";

let canvas: HTMLCanvasElement | null = null;

function getCanvas(): HTMLCanvasElement {
  if (!canvas) canvas = document.createElement("canvas");
  return canvas;
}

function toBlob(
  target: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    target.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("toBlob failed"))),
      type,
      quality,
    );
  });
}

export async function encodePage(
  img: PreparedImage,
  quality: Quality,
): Promise<Uint8Array> {
  const preset = QUALITY_PRESETS[quality];
  const target = getCanvas();
  const bitmap = await createImageBitmap(img.working);
  try {
    const size = fitWithin(bitmap.width, bitmap.height, preset.maxLong);
    const canvasSize = rotatedSize(size.width, size.height, img.rotation);
    target.width = canvasSize.width;
    target.height = canvasSize.height;
    const ctx = target.getContext("2d");
    if (!ctx) throw new Error("No canvas context");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvasSize.width, canvasSize.height);
    if (img.rotation === 0) {
      ctx.drawImage(bitmap, 0, 0, size.width, size.height);
    } else {
      ctx.translate(canvasSize.width / 2, canvasSize.height / 2);
      ctx.rotate((img.rotation * Math.PI) / 180);
      ctx.drawImage(
        bitmap,
        -size.width / 2,
        -size.height / 2,
        size.width,
        size.height,
      );
    }
    const blob = await toBlob(target, "image/jpeg", preset.jpegQuality);
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    bitmap.close();
  }
}

export function releaseEncoder(): void {
  if (canvas) {
    canvas.width = 0;
    canvas.height = 0;
  }
}
