"use client";

import { useImageList } from "@/state/useImageList";
import { AddImages } from "./AddImages";
import { AddStatus } from "./AddStatus";
import { ImageGrid } from "./ImageGrid";

export function ImageWorkspace() {
  const { state, addFiles, remove } = useImageList();
  return (
    <div className="flex flex-col gap-4">
      <AddImages
        hasImages={state.images.length > 0}
        disabled={state.adding !== null}
        onFiles={(files) => void addFiles(files)}
      />
      <AddStatus adding={state.adding} messages={state.messages} />
      <ImageGrid images={state.images} onRemove={remove} />
    </div>
  );
}
