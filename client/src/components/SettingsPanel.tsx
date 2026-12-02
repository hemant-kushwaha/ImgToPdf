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
  onSelect: (value: V) => void;
};

function OptionGroup<V extends string>({
  legend,
  options,
  labels,
  value,
  disabled,
  onSelect,
}: GroupProps<V>) {
  return (
    <fieldset disabled={disabled} className="flex flex-col gap-2">
      <legend className="mb-2 text-base font-semibold text-gray-900">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onSelect(option)}
            className={`inline-flex min-h-12 min-w-12 items-center justify-center rounded-lg border px-4 py-2 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50 ${
              option === value
                ? "border-blue-700 bg-blue-700 text-white"
                : "border-gray-400 bg-white text-gray-900"
            }`}
          >
            {labels[option]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SettingsPanel({ settings, disabled, onChange }: Props) {
  return (
    <section className="flex flex-col gap-4 border-t border-gray-300 pt-4">
      <h2 className="text-xl font-bold text-gray-900">
        {text.settings.heading}
      </h2>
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
