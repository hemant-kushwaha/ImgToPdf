import type { Rotation } from "@/lib/image/prepare";
import type { PdfSettings } from "./options";

export const A4 = { width: 595.28, height: 841.89 } as const;

export type PageLayout = {
  pageW: number;
  pageH: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

export function rotatedSize(
  width: number,
  height: number,
  rotation: Rotation,
): { width: number; height: number } {
  return rotation === 90 || rotation === 270
    ? { width: height, height: width }
    : { width, height };
}

export function layoutPage(
  img: { width: number; height: number; rotation: Rotation },
  settings: PdfSettings,
): PageLayout {
  void settings;
  const shape = rotatedSize(img.width, img.height, img.rotation);
  const landscape = shape.width > shape.height;
  const pageW = landscape ? A4.height : A4.width;
  const pageH = landscape ? A4.width : A4.height;
  const scale = Math.min(pageW / shape.width, pageH / shape.height);
  const w = shape.width * scale;
  const h = shape.height * scale;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}
