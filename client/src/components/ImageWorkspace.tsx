"use client";

import { useCreatePdf } from "@/state/useCreatePdf";
import { useImageList } from "@/state/useImageList";
import { useSettings } from "@/state/useSettings";
import { AddImages } from "./AddImages";
import { AddStatus } from "./AddStatus";
import { CreatePanel } from "./CreatePanel";
import { ImageGrid } from "./ImageGrid";
import { SettingsPanel } from "./SettingsPanel";

export function ImageWorkspace() {
  const { state, addFiles, remove, move, rotate } = useImageList();
  const { state: createState, create, clear } = useCreatePdf();
  const { settings, update } = useSettings();
  const building = createState.status === "building";
  const adding = state.adding !== null;

  return (
    <div className="flex flex-col gap-4">
      <AddImages
        hasImages={state.images.length > 0}
        disabled={adding || building}
        onFiles={(files) => {
          clear();
          void addFiles(files);
        }}
      />
      <AddStatus adding={state.adding} messages={state.messages} />
      <ImageGrid
        images={state.images}
        onRemove={(id) => {
          clear();
          remove(id);
        }}
        onMove={(id, to) => {
          clear();
          move(id, to);
        }}
        onRotate={(id) => {
          clear();
          rotate(id);
        }}
        disabled={building}
      />
      {state.images.length > 0 ? (
        <>
          <SettingsPanel
            settings={settings}
            disabled={building}
            onChange={(patch) => {
              clear();
              update(patch);
            }}
          />
          <CreatePanel
            images={state.images}
            state={createState}
            busy={adding}
            onCreate={(fileName) =>
              void create(state.images, fileName, settings)
            }
            onClear={clear}
          />
        </>
      ) : null}
    </div>
  );
}
