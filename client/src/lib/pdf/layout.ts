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

export function layoutPage(
  img: { width: number; height: number },
  settings: PdfSettings,
): PageLayout {
  void settings;
  const landscape = img.width > img.height;
  const pageW = landscape ? A4.height : A4.width;
  const pageH = landscape ? A4.width : A4.height;
  const scale = Math.min(pageW / img.width, pageH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  return { pageW, pageH, x: (pageW - w) / 2, y: (pageH - h) / 2, w, h };
}
