"use client";

import { useEffect } from "react";

// While active, asks the browser to confirm before the tab is closed or reloaded.
export function useLeaveWarning(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [active]);
}
