"use client";

import { useCreatePdf } from "@/state/useCreatePdf";
import { shouldWarnBeforeLeave } from "@/state/images";
import { useImageList } from "@/state/useImageList";
import { useLeaveWarning } from "@/state/useLeaveWarning";
import { useSettings } from "@/state/useSettings";
import { AddImages } from "./AddImages";
import { AddStatus } from "./AddStatus";
import { CreatePanel } from "./CreatePanel";
import { HowItWorks } from "./HowItWorks";
import { ImageGrid } from "./ImageGrid";
import { SettingsPanel } from "./SettingsPanel";

export function ImageWorkspace() {
  const { state, addFiles, remove, move, rotate, markDownloaded } =
    useImageList();
  const { state: createState, create, clear } = useCreatePdf();
  const { settings, update } = useSettings();
  const building = createState.status === "building";
  const adding = state.adding !== null;
  useLeaveWarning(shouldWarnBeforeLeave(state));

  const hasImages = state.images.length > 0;

  return (
    <div className="flex flex-col gap-10">
      <div
        className={`flex flex-col gap-4 ${
          hasImages
            ? "lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-8"
            : ""
        }`}
      >
        <div className="flex min-w-0 flex-col gap-4">
          <AddImages
            count={state.images.length}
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
        </div>
        {hasImages ? (
          <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:-m-1 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:p-1">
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
              onDownloaded={markDownloaded}
            />
          </div>
        ) : null}
      </div>
      {hasImages ? null : <HowItWorks />}
    </div>
  );
}
