"use client";

import {
  MARGINS,
  ORIENTATIONS,
  PAGE_SIZES,
  QUALITIES,
  type PdfSettings,
} from "@/lib/pdf/options";
import { text } from "@/text/en";

type Props = {
  settings: PdfSettings;
  disabled: boolean;
  onChange: (patch: Partial<PdfSettings>) => void;
};

type GroupProps<V extends string> = {
  legend: string;
  options: readonly V[];
  labels: Record<V, string>;
  value: V;
  disabled: boolean;
  hint?: string;
  onSelect: (value: V) => void;
};

function OptionGroup<V extends string>({
  legend,
  options,
  labels,
  value,
  disabled,
  hint,
  onSelect,
}: GroupProps<V>) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold text-ink">{legend}</legend>
      <div className="flex gap-1 rounded-xl border border-line bg-paper p-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onSelect(option)}
            className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-lg px-2 py-2 text-center text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              option === value
                ? "bg-accent text-white"
                : "bg-transparent text-ink hover:bg-accent-soft"
            }`}
          >
            {labels[option]}
          </button>
        ))}
      </div>
      {hint ? <p className="text-sm text-muted">{hint}</p> : null}
    </fieldset>
  );
}

export function SettingsPanel({ settings, disabled, onChange }: Props) {
  return (
    <section className="flex flex-col gap-5 rounded-2xl border border-line bg-sheet p-4 shadow-sheet sm:p-5">
      <h2 className="text-xl font-bold text-ink">{text.settings.heading}</h2>
      <OptionGroup
        legend={text.settings.pageSize.legend}
        options={PAGE_SIZES}
        labels={text.settings.pageSize}
        value={settings.pageSize}
        disabled={disabled}
        onSelect={(pageSize) => onChange({ pageSize })}
      />
      <OptionGroup
        legend={text.settings.orientation.legend}
        options={ORIENTATIONS}
        labels={text.settings.orientation}
        value={settings.orientation}
        disabled={disabled || settings.pageSize === "fit"}
        hint={settings.pageSize === "fit" ? text.settings.fitHint : undefined}
        onSelect={(orientation) => onChange({ orientation })}
      />
      <OptionGroup
        legend={text.settings.margin.legend}
        options={MARGINS}
        labels={text.settings.margin}
        value={settings.margin}
        disabled={disabled}
        onSelect={(margin) => onChange({ margin })}
      />
      <OptionGroup
        legend={text.settings.quality.legend}
        options={QUALITIES}
        labels={text.settings.quality}
        value={settings.quality}
        disabled={disabled}
        onSelect={(quality) => onChange({ quality })}
      />
    </section>
  );
}
