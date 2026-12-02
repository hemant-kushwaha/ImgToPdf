import { z } from "zod";
import {
  DEFAULT_PDF_SETTINGS,
  MARGINS,
  ORIENTATIONS,
  PAGE_SIZES,
  QUALITIES,
  type PdfSettings,
} from "./pdf/options";

export const SETTINGS_KEY = "imagetopdf.settings.v1";

const settingsSchema = z.object({
  pageSize: z.enum(PAGE_SIZES).catch(DEFAULT_PDF_SETTINGS.pageSize),
  orientation: z.enum(ORIENTATIONS).catch(DEFAULT_PDF_SETTINGS.orientation),
  margin: z.enum(MARGINS).catch(DEFAULT_PDF_SETTINGS.margin),
  quality: z.enum(QUALITIES).catch(DEFAULT_PDF_SETTINGS.quality),
});

export function parseSettings(raw: string | null): PdfSettings {
  if (raw === null) return DEFAULT_PDF_SETTINGS;
  try {
    const result = settingsSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : DEFAULT_PDF_SETTINGS;
  } catch {
    return DEFAULT_PDF_SETTINGS;
  }
}

export function loadSettings(): PdfSettings {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_KEY));
  } catch {
    return DEFAULT_PDF_SETTINGS;
  }
}

export function saveSettings(settings: PdfSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Storage may be full, blocked or missing. Settings just are not kept.
  }
}
