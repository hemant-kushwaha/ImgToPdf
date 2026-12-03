import Link from "next/link";
import { text } from "@/text/en";

export function Footer() {
  return (
    <footer className="mx-auto mt-8 max-w-6xl border-t border-line px-4 pb-8 pt-2 text-sm text-muted sm:px-6">
      <Link
        href="/privacy"
        className="inline-flex min-h-12 items-center underline hover:text-ink"
      >
        {text.footer.privacyLink}
      </Link>
    </footer>
  );
}
