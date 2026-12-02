"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { trackPdfCreated } from "@/lib/analytics";
import { cleanFileName } from "@/lib/filename";
import type { PreparedImage } from "@/lib/image/prepare";
import { buildPdf } from "@/lib/pdf/build";
import type { PdfSettings } from "@/lib/pdf/options";
import { createReducer, initialCreateState, type CreateState } from "./create";

export function useCreatePdf(): {
  state: CreateState;
  create: (
    images: PreparedImage[],
    fileName: string,
    settings: PdfSettings,
  ) => Promise<void>;
  clear: () => void;
} {
  const [state, dispatch] = useReducer(createReducer, initialCreateState);
  const urlRef = useRef<string | null>(null);
  const buildingRef = useRef(false);
  const mountedRef = useRef(true);
  const generationRef = useRef(0);

  const revokeCurrent = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      generationRef.current += 1;
      revokeCurrent();
    };
  }, [revokeCurrent]);

  const create = useCallback(
    async (
      images: PreparedImage[],
      fileName: string,
      settings: PdfSettings,
    ) => {
      if (buildingRef.current) return;
      buildingRef.current = true;
      revokeCurrent();
      const generation = ++generationRef.current;
      const isCurrent = () =>
        mountedRef.current && generationRef.current === generation;
      const cleaned = cleanFileName(fileName);
      dispatch({ type: "started", total: images.length });
      try {
        const blob = await buildPdf(
          images,
          settings,
          (page, total) => {
            if (isCurrent()) dispatch({ type: "progressed", page, total });
          },
          undefined,
          isCurrent,
        );
        if (!isCurrent()) return;
        const url = URL.createObjectURL(blob);
        urlRef.current = url;
        dispatch({
          type: "succeeded",
          result: { blob, url, bytes: blob.size, fileName: cleaned },
        });
        trackPdfCreated();
      } catch {
        if (isCurrent()) dispatch({ type: "failed" });
      } finally {
        buildingRef.current = false;
      }
    },
    [revokeCurrent],
  );

  const clear = useCallback(() => {
    generationRef.current += 1;
    revokeCurrent();
    dispatch({ type: "cleared" });
  }, [revokeCurrent]);

  return { state, create, clear };
}
