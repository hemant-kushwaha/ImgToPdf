import type { Metadata } from "next";
import Link from "next/link";
import { text } from "@/text/en";

export const metadata: Metadata = {
  title: `${text.privacy.title} - ${text.app.name}`,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex max-w-2xl flex-col gap-4 rounded-2xl border border-line bg-sheet p-6 shadow-sheet sm:p-8">
        <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          {text.privacy.title}
        </h1>
        <p className="text-base text-muted">{text.privacy.filesStay}</p>
        <p className="text-base text-muted">{text.privacy.settingsSaved}</p>
        <p className="text-base text-muted">{text.privacy.analytics}</p>
        <p className="text-base text-muted">{text.privacy.noAccounts}</p>
        <Link
          href="/"
          className="inline-flex min-h-12 items-center text-base font-semibold text-accent underline"
        >
          {text.privacy.backLink}
        </Link>
      </div>
    </main>
  );
}
