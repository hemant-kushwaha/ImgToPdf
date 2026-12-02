import Link from "next/link";
import { text } from "@/text/en";

export function Footer() {
  return (
    <footer className="mx-auto max-w-3xl px-4 pb-8 text-sm text-gray-700 sm:px-6">
      <Link
        href="/privacy"
        className="inline-flex min-h-12 items-center underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        {text.footer.privacyLink}
      </Link>
    </footer>
  );
}
