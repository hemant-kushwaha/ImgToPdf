"use client";

import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import type { PreparedImage } from "@/lib/image/prepare";
import { dropTarget } from "@/state/images";
import { text } from "@/text/en";
import { ImageCard } from "./ImageCard";

type Props = {
  images: PreparedImage[];
  onRemove: (id: string) => void;
  onMove: (id: string, to: number) => void;
  onRotate: (id: string) => void;
  disabled?: boolean;
};

export function ImageGrid({
  images,
  onRemove,
  onMove,
  onRotate,
  disabled = false,
}: Props) {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  if (images.length === 0) return null;

  const pageOf = (id: string | number): number =>
    images.findIndex((image) => image.id === id) + 1;

  const announcements: Announcements = {
    onDragStart: ({ active }) => text.grid.drag.pickedUp(pageOf(active.id)),
    onDragOver: ({ active, over }) =>
      over
        ? text.grid.drag.movedOver(pageOf(active.id), pageOf(over.id))
        : undefined,
    onDragEnd: ({ active, over }) =>
      over
        ? text.grid.drag.dropped(pageOf(active.id), pageOf(over.id))
        : text.grid.drag.cancelled(pageOf(active.id)),
    onDragCancel: ({ active }) => text.grid.drag.cancelled(pageOf(active.id)),
  };

  function handleDragEnd({ active, over }: DragEndEvent) {
    const to = dropTarget(
      images,
      String(active.id),
      over ? String(over.id) : null,
    );
    if (to !== null) onMove(String(active.id), to);
  }

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={handleDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: text.grid.drag.instructions },
      }}
    >
      <SortableContext
        items={images.map((image) => image.id)}
        strategy={rectSortingStrategy}
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-3">
          {images.map((image, index) => (
            <ImageCard
              key={image.id}
              image={image}
              index={index}
              count={images.length}
              disabled={disabled}
              onRemove={onRemove}
              onMove={onMove}
              onRotate={onRotate}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
