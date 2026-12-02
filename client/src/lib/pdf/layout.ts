import type { Rotation } from "@/lib/image/prepare";
import type { Margin, PdfSettings } from "./options";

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

export const LETTER = { width: 612, height: 792 } as const;

export const MARGIN_POINTS: Record<Margin, number> = {
  none: 0,
  small: 24,
  large: 48,
};

export function layoutPage(
  img: { width: number; height: number; rotation: Rotation },
  settings: PdfSettings,
): PageLayout {
  const shape = rotatedSize(img.width, img.height, img.rotation);
  const margin = MARGIN_POINTS[settings.margin];

  if (settings.pageSize === "fit") {
    const scale = A4.height / Math.max(shape.width, shape.height);
    const w = shape.width * scale;
    const h = shape.height * scale;
    return {
      pageW: w + 2 * margin,
      pageH: h + 2 * margin,
      x: margin,
      y: margin,
      w,
      h,
    };
  }

  const base = settings.pageSize === "letter" ? LETTER : A4;
  const landscape =
    settings.orientation === "auto"
      ? shape.width > shape.height
      : settings.orientation === "landscape";
  const pageW = landscape ? base.height : base.width;
  const pageH = landscape ? base.width : base.height;
  const boxW = pageW - 2 * margin;
  const boxH = pageH - 2 * margin;
  const scale = Math.min(boxW / shape.width, boxH / shape.height);
  const w = shape.width * scale;
  const h = shape.height * scale;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}
