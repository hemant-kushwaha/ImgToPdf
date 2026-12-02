export const UMAMI_SCRIPT_SRC = "https://cloud.umami.is/script.js";

declare global {
  interface Window {
    umami?: { track: (eventName: string) => void };
  }
}

export function umamiScriptProps(
  websiteId: string | undefined,
): { src: string; "data-website-id": string } | null {
  if (!websiteId) return null;
  return { src: UMAMI_SCRIPT_SRC, "data-website-id": websiteId };
}

// Counts one finished PDF. Sends the event name only: no properties, no file data.
export function trackPdfCreated(): void {
  try {
    window.umami?.track("pdf_created");
  } catch {
    // Analytics must never break the app.
  }
}
