import Link from "next/link";
import { text } from "@/text/en";
import { FileIcon } from "./Icons";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-sheet">
      <div className="mx-auto flex max-w-6xl items-center px-4 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-14 items-center gap-2 text-lg font-bold text-ink"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-white">
            <FileIcon className="size-5" />
          </span>
          {text.app.name}
        </Link>
      </div>
    </header>
  );
}
