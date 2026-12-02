export const PAGE_SIZES = ["a4", "letter", "fit"] as const;
export const ORIENTATIONS = ["auto", "portrait", "landscape"] as const;
export const MARGINS = ["none", "small", "large"] as const;
export const QUALITIES = ["high", "medium", "small"] as const;

export type PageSize = (typeof PAGE_SIZES)[number];
export type Orientation = (typeof ORIENTATIONS)[number];
export type Margin = (typeof MARGINS)[number];
export type Quality = (typeof QUALITIES)[number];

export type PdfSettings = {
  pageSize: PageSize;
  orientation: Orientation;
  margin: Margin;
  quality: Quality;
};

export const DEFAULT_PDF_SETTINGS: PdfSettings = {
  pageSize: "a4",
  orientation: "auto",
  margin: "none",
  quality: "medium",
};

export type QualityPreset = { maxLong: number; jpegQuality: number };

export const QUALITY_PRESETS: Record<Quality, QualityPreset> = {
  high: { maxLong: 2400, jpegQuality: 0.85 },
  medium: { maxLong: 1600, jpegQuality: 0.75 },
  small: { maxLong: 1200, jpegQuality: 0.6 },
};
