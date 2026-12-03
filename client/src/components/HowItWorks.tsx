import { text } from "@/text/en";

export function HowItWorks() {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-bold text-ink">{text.home.stepsHeading}</h2>
      <ol className="grid gap-3 sm:grid-cols-3">
        {text.home.steps.map((step, index) => (
          <li
            key={step}
            className="flex items-start gap-3 rounded-xl border border-line bg-sheet p-4 shadow-sheet"
          >
            <span
              aria-hidden="true"
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-base font-bold text-accent"
            >
              {index + 1}
            </span>
            <span className="text-base text-ink">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
