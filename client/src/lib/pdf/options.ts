export type PageSize = "a4";
export type Orientation = "auto";
export type Margin = "none";
export type Quality = "high" | "medium" | "small";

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
