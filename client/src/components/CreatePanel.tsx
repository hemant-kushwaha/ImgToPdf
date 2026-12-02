"use client";

import { useState, type ChangeEvent } from "react";
import { defaultFileName } from "@/lib/filename";
import { formatBytes } from "@/lib/formatBytes";
import type { PreparedImage } from "@/lib/image/prepare";
import type { CreateState } from "@/state/create";
import { text } from "@/text/en";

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
  const building = state.status === "building";

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setName(event.currentTarget.value);
    onClear();
  }

  return (
    <section className="flex flex-col gap-3 border-t border-gray-300 pt-4">
      <label className="flex flex-col gap-1 text-base font-semibold text-gray-900">
        {text.create.fileNameLabel}
        <input
          type="text"
          value={name}
          onChange={handleChange}
          disabled={building}
          className="min-h-12 rounded-lg border border-gray-400 px-3 py-2 text-base font-normal text-gray-900 disabled:opacity-50"
        />
      </label>
      <button
        type="button"
        onClick={() => onCreate(name)}
        disabled={busy || building || images.length === 0}
        className="inline-flex min-h-12 items-center justify-center rounded-lg bg-blue-700 px-5 py-3 text-base font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {text.create.createButton}
      </button>
      <div role="status" className="text-sm text-gray-700">
        {state.status === "building"
          ? text.create.building(Math.max(1, state.page), state.total)
          : null}
      </div>
      {state.status === "ready" ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-bold text-gray-900">
            {text.create.readyHeading}
          </h2>
          <p className="text-base text-gray-700">
            {text.create.size(formatBytes(state.result.bytes))}
          </p>
          <a
            href={state.result.url}
            download={state.result.fileName}
            onClick={onDownloaded}
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-green-700 px-5 py-3 text-base font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
          >
            {text.create.download}
          </a>
        </div>
      ) : null}
      {state.status === "error" ? (
        <div role="alert" className="flex flex-col gap-1 text-red-800">
          <p className="text-base font-semibold">{text.create.error}</p>
          <p className="text-sm">{text.create.errorHint}</p>
        </div>
      ) : null}
    </section>
  );
}
