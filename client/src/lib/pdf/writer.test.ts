import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { layoutPage } from "./layout";
import { DEFAULT_PDF_SETTINGS } from "./options";
import { TINY_JPEG } from "./__fixtures__/tinyJpeg";
import { createWriter } from "./writer";

const SRC = resolve(__dirname, "..", "..");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry) ? [path] : [];
  });
}

describe("createWriter", () => {
  it("writes a portrait and a landscape page of the expected sizes", async () => {
    const writer = await createWriter();
    const portrait = layoutPage(
      { width: 1200, height: 1600, rotation: 0 },
      DEFAULT_PDF_SETTINGS,
    );
    const landscape = layoutPage(
      { width: 1600, height: 1200, rotation: 0 },
      DEFAULT_PDF_SETTINGS,
    );
    await writer.addJpegPage(TINY_JPEG, portrait);
    await writer.addJpegPage(TINY_JPEG, landscape);
    const bytes = await writer.save();

    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(2);
    const first = doc.getPage(0).getSize();
    const second = doc.getPage(1).getSize();
    expect(first.width).toBeCloseTo(595.28, 2);
    expect(first.height).toBeCloseTo(841.89, 2);
    expect(second.width).toBeCloseTo(841.89, 2);
    expect(second.height).toBeCloseTo(595.28, 2);
  });
});

describe("pdf-lib import guard", () => {
  const files = sourceFiles(SRC).filter(
    (file) => !/\.test\.(ts|tsx)$/.test(file),
  );

  it("is mentioned only by writer.ts outside the tests", () => {
    const mentions = files.filter((file) =>
      readFileSync(file, "utf8").includes("pdf-lib"),
    );
    expect(mentions.map((file) => file.slice(SRC.length + 1))).toEqual([
      join("lib", "pdf", "writer.ts"),
    ]);
  });

  it("loads pdf-lib in writer.ts only through a dynamic import", () => {
    const source = readFileSync(join(SRC, "lib", "pdf", "writer.ts"), "utf8");
    expect(source).not.toMatch(/from\s+["']pdf-lib["']/);
    expect(source).toMatch(/await import\("pdf-lib"\)/);
  });
});
