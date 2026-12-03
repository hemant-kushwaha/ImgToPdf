import type { ChangeEvent } from "react";
import { MAX_IMAGES } from "@/state/images";
import { text } from "@/text/en";
import { CameraIcon, FileIcon, LockIcon, PlusIcon } from "./Icons";

const ACCEPT = "image/jpeg,image/png,image/webp";

type Props = {
  count: number;
  disabled: boolean;
  onFiles: (files: File[]) => void;
};

const buttonClass =
  "focus-ring inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-base font-semibold transition-colors";
const primaryClass = `${buttonClass} bg-accent text-white hover:bg-accent-strong`;
const secondaryClass = `${buttonClass} border border-accent bg-sheet text-accent hover:bg-accent-soft`;

export function AddImages({ count, disabled, onFiles }: Props) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (files.length > 0) onFiles(files);
  }

  const stateClass = disabled ? "opacity-50 cursor-not-allowed" : "";
  const hasImages = count > 0;

  const addButton = (
    <label className={`${primaryClass} ${stateClass}`}>
      <PlusIcon />
      <span>{hasImages ? text.add.addMore : text.add.addImages}</span>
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
  );

  const cameraButton = (
    <label className={`${secondaryClass} ${stateClass}`}>
      <CameraIcon />
      <span>{text.add.takePhoto}</span>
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
  );

  // One stable tree: the inputs and buttons keep their place whether the card
  // or the compact toolbar is showing, so focus survives the first image.
  return (
    <div
      className={
        hasImages
          ? "flex flex-col gap-3 rounded-2xl border border-line bg-sheet p-3 shadow-sheet sm:flex-row sm:items-center sm:justify-between"
          : "flex flex-col items-center gap-5 rounded-2xl border-2 border-dashed border-line-strong bg-sheet px-5 py-10 text-center shadow-sheet sm:py-14"
      }
    >
      {hasImages ? null : (
        <span className="flex size-16 items-center justify-center rounded-full bg-accent-soft text-accent">
          <FileIcon className="size-8" />
        </span>
      )}
      {hasImages ? null : (
        <h2 className="text-2xl font-bold text-ink">{text.add.cardHeading}</h2>
      )}
      <div
        className={
          hasImages
            ? "flex flex-col gap-3 sm:flex-row"
            : "flex w-full max-w-sm flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center"
        }
      >
        {addButton}
        {cameraButton}
      </div>
      {hasImages ? (
        <p className="text-base font-semibold text-muted">
          {text.add.count(count, MAX_IMAGES)}
        </p>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted">
          <LockIcon className="size-4" />
          <span>{text.add.privacy}</span>
        </p>
      )}
    </div>
  );
}
