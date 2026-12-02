import type { Metadata } from "next";
import Link from "next/link";
import { text } from "@/text/en";

export const metadata: Metadata = {
  title: `${text.privacy.title} - ${text.app.name}`,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
        {text.privacy.title}
      </h1>
      <p className="text-base text-gray-700">{text.privacy.filesStay}</p>
      <p className="text-base text-gray-700">{text.privacy.settingsSaved}</p>
      <p className="text-base text-gray-700">{text.privacy.analytics}</p>
      <p className="text-base text-gray-700">{text.privacy.noAccounts}</p>
      <Link
        href="/"
        className="inline-flex min-h-12 items-center text-base text-blue-800 underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
      >
        {text.privacy.backLink}
      </Link>
    </main>
  );
}
