import type { ChangeEvent } from "react";
import { text } from "@/text/en";

const ACCEPT = "image/jpeg,image/png,image/webp";

type Props = {
  hasImages: boolean;
  disabled: boolean;
  onFiles: (files: File[]) => void;
};

const buttonClass =
  "inline-flex min-h-12 cursor-pointer items-center justify-center rounded-lg px-5 py-3 text-base font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-700";

export function AddImages({ hasImages, disabled, onFiles }: Props) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length > 0) onFiles(files);
  }

  const stateClass = disabled ? "opacity-50 cursor-not-allowed" : "";

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label
          className={`${buttonClass} bg-blue-700 text-white ${stateClass}`}
        >
          {hasImages ? text.add.addMore : text.add.addImages}
          <input
            type="file"
            multiple
            accept={ACCEPT}
            disabled={disabled}
            onChange={handleChange}
            className="sr-only"
            data-testid="add-input"
          />
        </label>
        <label
          className={`${buttonClass} border border-blue-700 text-blue-700 ${stateClass}`}
        >
          {text.add.takePhoto}
          <input
            type="file"
            accept={ACCEPT}
            capture="environment"
            disabled={disabled}
            onChange={handleChange}
            className="sr-only"
            data-testid="camera-input"
          />
        </label>
      </div>
      <p className="text-sm text-gray-700">{text.add.privacy}</p>
    </div>
  );
}
