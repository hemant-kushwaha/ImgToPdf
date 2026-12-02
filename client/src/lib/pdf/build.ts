import type { PreparedImage } from "@/lib/image/prepare";
import { encodePage, releaseEncoder } from "./encode";
import { layoutPage } from "./layout";
import type { PdfSettings, Quality } from "./options";
import { createWriter, type PdfWriter } from "./writer";

export type BuildDeps = {
  encode: (img: PreparedImage, quality: Quality) => Promise<Uint8Array>;
  createWriter: () => Promise<PdfWriter>;
  release: () => void;
};

const defaultDeps: BuildDeps = {
  encode: encodePage,
  createWriter,
  release: releaseEncoder,
};

export class BuildCancelledError extends Error {
  constructor() {
    super("PDF build was cancelled");
    this.name = "BuildCancelledError";
  }
}

// isCurrent is checked between pages. When it returns false the build stops
// before the next page, releases the encoder and rejects with
// BuildCancelledError.
export async function buildPdf(
  images: PreparedImage[],
  settings: PdfSettings,
  onProgress: (page: number, total: number) => void,
  deps: BuildDeps = defaultDeps,
  isCurrent: () => boolean = () => true,
): Promise<Blob> {
  if (images.length === 0) throw new Error("No images to build a PDF from");
  try {
    const writer = await deps.createWriter();
    const total = images.length;
    for (let index = 0; index < total; index++) {
      if (!isCurrent()) throw new BuildCancelledError();
      const image = images[index];
      onProgress(index + 1, total);
      const jpeg = await deps.encode(image, settings.quality);
      await writer.addJpegPage(jpeg, layoutPage(image, settings));
    }
    if (!isCurrent()) throw new BuildCancelledError();
    const bytes = await writer.save();
    return new Blob([bytes as BlobPart], { type: "application/pdf" });
  } finally {
    deps.release();
  }
}
