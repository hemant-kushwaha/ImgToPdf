"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { detectType, readHeader } from "@/lib/image/detect";
import { prepareImage } from "@/lib/image/prepare";
import {
  MAX_IMAGES,
  imagesReducer,
  initialImageState,
  roomLeft,
  type ImageListState,
} from "./images";

export function useImageList(): {
  state: ImageListState;
  addFiles: (files: File[]) => Promise<void>;
  remove: (id: string) => void;
  move: (id: string, to: number) => void;
  rotate: (id: string) => void;
  markDownloaded: () => void;
} {
  const [state, dispatch] = useReducer(imagesReducer, initialImageState);
  const imagesRef = useRef(state.images);

  useEffect(() => {
    imagesRef.current = state.images;
  }, [state.images]);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const image of imagesRef.current) {
        URL.revokeObjectURL(image.thumbUrl);
      }
    };
  }, []);

  const addFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;
      const room = roomLeft(state);
      if (room === 0) {
        dispatch({ type: "limitReached", refused: files.length });
        return;
      }

      dispatch({ type: "addStarted", total: files.length });
      let added = 0;
      let refused = 0;
      for (let index = 0; index < files.length; index++) {
        if (added >= room) {
          refused += files.length - index;
          break;
        }
        const file = files[index];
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
            if (!mountedRef.current) {
              URL.revokeObjectURL(image.thumbUrl);
              return;
            }
            if (imagesRef.current.length >= MAX_IMAGES) {
              URL.revokeObjectURL(image.thumbUrl);
              refused += 1;
            } else {
              added += 1;
              dispatch({ type: "added", image });
            }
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

  const move = useCallback((id: string, to: number) => {
    dispatch({ type: "moved", id, to });
  }, []);

  const rotate = useCallback((id: string) => {
    dispatch({ type: "rotated", id });
  }, []);

  const markDownloaded = useCallback(() => {
    dispatch({ type: "downloaded" });
  }, []);

  return { state, addFiles, remove, move, rotate, markDownloaded };
}
