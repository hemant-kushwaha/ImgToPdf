"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_PDF_SETTINGS, type PdfSettings } from "@/lib/pdf/options";
import { parseSettings, saveSettings, SETTINGS_KEY } from "@/lib/settings";

const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedValue: PdfSettings = DEFAULT_PDF_SETTINGS;
// Used only when localStorage cannot be written, so the choice still works
// until the page is closed.
let memoryValue: PdfSettings | null = null;

function readRaw(): string | null {
  try {
    return localStorage.getItem(SETTINGS_KEY);
  } catch {
    return null;
  }
}

function getSnapshot(): PdfSettings {
  if (memoryValue) return memoryValue;
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedValue = parseSettings(raw);
  }
  return cachedValue;
}

function getServerSnapshot(): PdfSettings {
  return DEFAULT_PDF_SETTINGS;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SETTINGS_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function applyPatch(patch: Partial<PdfSettings>): void {
  const next: PdfSettings = { ...getSnapshot(), ...patch };
  saveSettings(next);
  memoryValue = readRaw() === JSON.stringify(next) ? null : next;
  listeners.forEach((listener) => listener());
}

export function useSettings(): {
  settings: PdfSettings;
  update: (patch: Partial<PdfSettings>) => void;
} {
  const settings = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const update = useCallback((patch: Partial<PdfSettings>) => {
    applyPatch(patch);
  }, []);
  return { settings, update };
}
