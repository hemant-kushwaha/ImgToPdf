"use client";

import { useId, useState, type ChangeEvent } from "react";
import { defaultFileName } from "@/lib/filename";
import { formatBytes } from "@/lib/formatBytes";
import type { PreparedImage } from "@/lib/image/prepare";
import type { CreateState } from "@/state/create";
import { text } from "@/text/en";
import { AlertIcon, CheckIcon } from "./Icons";

type Props = {
  images: PreparedImage[];
  state: CreateState;
  busy: boolean;
  onCreate: (fileName: string) => void;
  onClear: () => void;
  onDownloaded: () => void;
};

export function CreatePanel({
  images,
  state,
  busy,
  onCreate,
  onClear,
  onDownloaded,
}: Props) {
  const [name, setName] = useState(() => defaultFileName(new Date()));
  const inputId = useId();
  const building = state.status === "building";
  const percent =
    state.status === "building" && state.total > 0
      ? Math.round((Math.max(0, state.page) / state.total) * 100)
      : 0;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setName(event.currentTarget.value);
    onClear();
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-sheet p-4 shadow-sheet sm:p-5">
      <div className="flex flex-col gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold text-ink">
          {text.create.fileNameLabel}
        </label>
        <div className="flex items-center gap-2">
          <input
            id={inputId}
            type="text"
            value={name}
            onChange={handleChange}
            disabled={building}
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-line-strong bg-sheet px-3 py-2 text-base text-ink disabled:opacity-50"
          />
          <span className="text-base font-semibold text-muted">
            {text.create.fileNameSuffix}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onCreate(name)}
        disabled={busy || building || images.length === 0}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-accent"
      >
        {text.create.createButton}
      </button>
      <div className={building ? "flex flex-col gap-2" : "contents"}>
        <div
          role="status"
          className={building ? "text-sm font-medium text-muted" : "sr-only"}
        >
          {state.status === "building"
            ? text.create.building(Math.max(1, state.page), state.total)
            : null}
        </div>
        {building ? (
          <div
            aria-hidden="true"
            className="h-1.5 w-full overflow-hidden rounded-full bg-line"
          >
            <div
              data-testid="create-progress"
              className="h-full rounded-full bg-accent transition-[width]"
              style={{ width: `${percent}%` }}
            />
          </div>
        ) : null}
      </div>
      {state.status === "ready" ? (
        <div className="flex flex-col gap-3 rounded-xl border border-success/30 bg-success-soft p-4">
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success text-white">
              <CheckIcon className="size-5" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <h2 className="text-lg font-bold text-ink">
                {text.create.readyHeading}
              </h2>
              <p className="break-all text-base font-semibold text-ink">
                {state.result.fileName}
              </p>
              <p className="text-sm text-muted">
                {text.create.size(formatBytes(state.result.bytes))}
              </p>
            </div>
          </div>
          <a
            href={state.result.url}
            download={state.result.fileName}
            onClick={onDownloaded}
            className="inline-flex min-h-14 w-full items-center justify-center rounded-xl bg-success px-5 py-3 text-lg font-bold text-white transition-colors hover:bg-success-strong"
          >
            {text.create.download}
          </a>
        </div>
      ) : null}
      {state.status === "error" ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-error/30 bg-error-soft p-4 text-error"
        >
          <AlertIcon className="mt-0.5 size-5" />
          <div className="flex flex-col gap-1">
            <p className="text-base font-semibold">{text.create.error}</p>
            <p className="text-sm">{text.create.errorHint}</p>
          </div>
        </div>
      ) : null}
    </section>
  );
}
