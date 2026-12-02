"use client";

import { useSortable } from "@dnd-kit/sortable";
import type { CSSProperties } from "react";
import Image from "next/image";
import type { PreparedImage, Rotation } from "@/lib/image/prepare";
import { text } from "@/text/en";

type Props = {
  image: PreparedImage;
  index: number;
  count: number;
  disabled: boolean;
  onRemove: (id: string) => void;
  onMove: (id: string, to: number) => void;
  onRotate: (id: string) => void;
};

const ROTATE_CLASS: Record<Rotation, string> = {
  0: "rotate-0",
  90: "rotate-90",
  180: "rotate-180",
  270: "rotate-270",
};

const ACTION_BUTTON =
  "flex h-11 min-w-11 flex-1 items-center justify-center rounded-md bg-white text-lg font-bold text-gray-900 shadow-sm ring-1 ring-gray-300 disabled:cursor-not-allowed disabled:opacity-50";

export function ImageCard({
  image,
  index,
  count,
  disabled,
  onRemove,
  onMove,
  onRotate,
}: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: image.id, disabled });
  const n = index + 1;

  const style: CSSProperties = {
    transform: transform
      ? `translate3d(${Math.round(transform.x)}px, ${Math.round(transform.y)}px, 0)`
      : undefined,
    transition,
    zIndex: isDragging ? 10 : undefined,
    opacity: isDragging ? 0.7 : undefined,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className="relative overflow-hidden rounded-lg border border-gray-300 bg-gray-50"
    >
      <div
        ref={setActivatorNodeRef}
        {...attributes}
        {...listeners}
        aria-label={text.grid.dragPage(n)}
        style={{ touchAction: "manipulation" }}
        className="relative cursor-grab select-none overflow-hidden"
      >
        <Image
          src={image.thumbUrl}
          alt={text.grid.page(n)}
          width={image.width}
          height={image.height}
          unoptimized
          draggable={false}
          className={`aspect-square w-full object-contain ${ROTATE_CLASS[image.rotation]}`}
        />
        <span className="absolute left-2 top-2 rounded-full bg-gray-900 px-2 py-0.5 text-sm font-semibold text-white">
          {n}
        </span>
      </div>
      <button
        type="button"
        onClick={() => onRemove(image.id)}
        disabled={disabled}
        aria-label={text.grid.removePage(n)}
        className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-full bg-white text-lg font-bold text-gray-900 shadow disabled:cursor-not-allowed disabled:opacity-50"
      >
        ×
      </button>
      <div className="flex gap-2 p-2">
        <button
          type="button"
          onClick={() => onMove(image.id, index - 1)}
          disabled={disabled || index === 0}
          aria-label={text.grid.moveEarlier(n)}
          className={ACTION_BUTTON}
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => onMove(image.id, index + 1)}
          disabled={disabled || index === count - 1}
          aria-label={text.grid.moveLater(n)}
          className={ACTION_BUTTON}
        >
          →
        </button>
        <button
          type="button"
          onClick={() => onRotate(image.id)}
          disabled={disabled}
          aria-label={text.grid.rotatePage(n)}
          className={ACTION_BUTTON}
        >
          ⟳
        </button>
      </div>
    </li>
  );
}
