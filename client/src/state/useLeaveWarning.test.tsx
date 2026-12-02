import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLeaveWarning } from "./useLeaveWarning";

function fireBeforeUnload(): Event {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useLeaveWarning", () => {
  it("prevents the unload while active", () => {
    renderHook(() => useLeaveWarning(true));
    expect(fireBeforeUnload().defaultPrevented).toBe(true);
  });

  it("does not prevent the unload while not active", () => {
    renderHook(() => useLeaveWarning(false));
    expect(fireBeforeUnload().defaultPrevented).toBe(false);
  });

  it("removes the listener when active turns false", () => {
    const { rerender } = renderHook(({ active }) => useLeaveWarning(active), {
      initialProps: { active: true },
    });
    expect(fireBeforeUnload().defaultPrevented).toBe(true);
    rerender({ active: false });
    expect(fireBeforeUnload().defaultPrevented).toBe(false);
  });

  it("removes the listener on unmount", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() => useLeaveWarning(true));
    expect(fireBeforeUnload().defaultPrevented).toBe(true);
    unmount();
    expect(remove).toHaveBeenCalledWith("beforeunload", expect.any(Function));
    expect(fireBeforeUnload().defaultPrevented).toBe(false);
  });
});
