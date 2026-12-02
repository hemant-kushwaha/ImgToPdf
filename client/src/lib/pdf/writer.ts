import type { PageLayout } from "./layout";

export type PdfWriter = {
  addJpegPage: (jpeg: Uint8Array, layout: PageLayout) => Promise<void>;
  save: () => Promise<Uint8Array>;
};

export async function createWriter(): Promise<PdfWriter> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  return {
    async addJpegPage(jpeg, layout) {
      const image = await doc.embedJpg(jpeg);
      const page = doc.addPage([layout.pageW, layout.pageH]);
      page.drawImage(image, {
        x: layout.x,
        y: layout.y,
        width: layout.w,
        height: layout.h,
      });
    },
    save() {
      return doc.save();
    },
  };
}
