"use client";

import { useCallback, useReducer } from "react";
import { detectType, readHeader } from "@/lib/image/detect";
import { prepareImage } from "@/lib/image/prepare";
import {
  imagesReducer,
  initialImageState,
  roomLeft,
  type ImageListState,
} from "./images";

export function useImageList(): {
  state: ImageListState;
  addFiles: (files: File[]) => Promise<void>;
  remove: (id: string) => void;
} {
  const [state, dispatch] = useReducer(imagesReducer, initialImageState);

  const addFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const room = roomLeft(state);
      const accepted = files.slice(0, room);
      const refused = files.length - accepted.length;

      dispatch({ type: "addStarted", total: accepted.length });
      for (const file of accepted) {
        try {
          const type = detectType(await readHeader(file));
          if (type === "heic") {
            dispatch({
              type: "rejected",
              message: { kind: "heic", fileName: file.name },
            });
          } else if (type === "unknown") {
            dispatch({
              type: "rejected",
              message: { kind: "unsupported", fileName: file.name },
            });
          } else {
            const image = await prepareImage(file);
            dispatch({ type: "added", image });
          }
        } catch {
          dispatch({
            type: "rejected",
            message: { kind: "failed", fileName: file.name },
          });
        }
      }
      if (refused > 0) {
        dispatch({ type: "rejected", message: { kind: "limit", refused } });
      }
      dispatch({ type: "addFinished" });
    },
    [state],
  );

  const remove = useCallback(
    (id: string) => {
      const image = state.images.find((item) => item.id === id);
      dispatch({ type: "removed", id });
      if (image) URL.revokeObjectURL(image.thumbUrl);
    },
    [state.images],
  );

  return { state, addFiles, remove };
}
