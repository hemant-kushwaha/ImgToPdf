import { text } from "@/text/en";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-3 px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
        {text.home.title}
      </h1>
      <p className="text-base text-gray-700 sm:text-lg">{text.home.tagline}</p>
    </main>
  );
}
