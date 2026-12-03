import { ImageWorkspace } from "@/components/ImageWorkspace";
import { text } from "@/text/en";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex max-w-2xl flex-col gap-3">
        <h1 className="text-4xl font-bold tracking-tight text-ink sm:text-5xl">
          {text.home.title}
        </h1>
        <p className="text-lg text-muted sm:text-xl">{text.home.tagline}</p>
      </div>
      <ImageWorkspace />
    </main>
  );
}
