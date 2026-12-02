import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trackPdfCreated } from "@/lib/analytics";
import type { PreparedImage } from "@/lib/image/prepare";
import { BuildCancelledError, buildPdf } from "@/lib/pdf/build";
import { DEFAULT_PDF_SETTINGS, type PdfSettings } from "@/lib/pdf/options";
import { useCreatePdf } from "./useCreatePdf";

vi.mock("@/lib/analytics", () => ({
  trackPdfCreated: vi.fn(),
}));

const mockTrack = vi.mocked(trackPdfCreated);

vi.mock("@/lib/pdf/build", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pdf/build")>()),
  buildPdf: vi.fn(),
}));

const mockBuild = vi.mocked(buildPdf);

const IMAGES: PreparedImage[] = [
  {
    id: "a",
    working: new Blob(["w"]),
    thumbUrl: "blob:a",
    width: 100,
    height: 100,
    rotation: 0,
  },
];

type Pending = {
  resolve: (blob: Blob) => void;
  reject: (error: Error) => void;
  isCurrent: () => boolean;
};

function deferBuild(): Pending[] {
  const builds: Pending[] = [];
  mockBuild.mockImplementation(
    (_images, _settings, _onProgress, _deps, isCurrent) =>
      new Promise<Blob>((resolve, reject) => {
        builds.push({ resolve, reject, isCurrent: isCurrent ?? (() => true) });
      }),
  );
  return builds;
}

const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();

beforeEach(() => {
  mockBuild.mockReset();
  mockTrack.mockReset();
  createObjectURL.mockReset();
  createObjectURL.mockImplementation(() => "blob:pdf");
  revokeObjectURL.mockReset();
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

describe("useCreatePdf cancellation", () => {
  it("tells the build to stop when cleared, and shows no error or URL", async () => {
    const builds = deferBuild();
    const { result } = renderHook(() => useCreatePdf());

    let created: Promise<void> = Promise.resolve();
    act(() => {
      created = result.current.create(IMAGES, "doc", DEFAULT_PDF_SETTINGS);
    });
    await waitFor(() => expect(builds).toHaveLength(1));
    expect(builds[0].isCurrent()).toBe(true);

    act(() => result.current.clear());
    expect(builds[0].isCurrent()).toBe(false);

    await act(async () => {
      builds[0].reject(new BuildCancelledError());
      await created;
    });

    expect(result.current.state.status).toBe("idle");
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("tells the build to stop on unmount and creates no object URL", async () => {
    const builds = deferBuild();
    const { result, unmount } = renderHook(() => useCreatePdf());

    let created: Promise<void> = Promise.resolve();
    act(() => {
      created = result.current.create(IMAGES, "doc", DEFAULT_PDF_SETTINGS);
    });
    await waitFor(() => expect(builds).toHaveLength(1));
    expect(builds[0].isCurrent()).toBe(true);

    unmount();
    expect(builds[0].isCurrent()).toBe(false);

    await act(async () => {
      builds[0].reject(new BuildCancelledError());
      await created;
    });

    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it("creates no object URL when a cancelled build still resolves", async () => {
    const builds = deferBuild();
    const { result } = renderHook(() => useCreatePdf());

    let created: Promise<void> = Promise.resolve();
    act(() => {
      created = result.current.create(IMAGES, "doc", DEFAULT_PDF_SETTINGS);
    });
    await waitFor(() => expect(builds).toHaveLength(1));

    act(() => result.current.clear());
    await act(async () => {
      builds[0].resolve(new Blob(["pdf"]));
      await created;
    });

    expect(createObjectURL).not.toHaveBeenCalled();
    expect(result.current.state.status).toBe("idle");
  });

  it("counts a created PDF once on success", async () => {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    const { result } = renderHook(() => useCreatePdf());

    await act(async () => {
      await result.current.create(IMAGES, "doc", DEFAULT_PDF_SETTINGS);
    });

    expect(result.current.state.status).toBe("ready");
    expect(mockTrack).toHaveBeenCalledTimes(1);
  });

  it("does not count a build that fails", async () => {
    mockBuild.mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useCreatePdf());

    await act(async () => {
      await result.current.create(IMAGES, "doc", DEFAULT_PDF_SETTINGS);
    });

    expect(result.current.state.status).toBe("error");
    expect(mockTrack).not.toHaveBeenCalled();
  });

  it("does not count a cleared build that later resolves", async () => {
    const builds = deferBuild();
    const { result } = renderHook(() => useCreatePdf());

    let created: Promise<void> = Promise.resolve();
    act(() => {
      created = result.current.create(IMAGES, "doc", DEFAULT_PDF_SETTINGS);
    });
    await waitFor(() => expect(builds).toHaveLength(1));

    act(() => result.current.clear());
    await act(async () => {
      builds[0].resolve(new Blob(["pdf"]));
      await created;
    });

    expect(mockTrack).not.toHaveBeenCalled();
  });

  it("does not count a cancelled build or one that finishes after unmount", async () => {
    const builds = deferBuild();
    const { result, unmount } = renderHook(() => useCreatePdf());

    let created: Promise<void> = Promise.resolve();
    act(() => {
      created = result.current.create(IMAGES, "doc", DEFAULT_PDF_SETTINGS);
    });
    await waitFor(() => expect(builds).toHaveLength(1));

    unmount();
    await act(async () => {
      builds[0].reject(new BuildCancelledError());
      await created;
    });

    expect(mockTrack).not.toHaveBeenCalled();
  });

  it("passes the settings given to create to buildPdf unchanged", async () => {
    const chosen: PdfSettings = {
      pageSize: "letter",
      orientation: "landscape",
      margin: "large",
      quality: "high",
    };
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    const { result } = renderHook(() => useCreatePdf());

    await act(async () => {
      await result.current.create(IMAGES, "doc", chosen);
    });

    expect(mockBuild).toHaveBeenCalledTimes(1);
    expect(mockBuild.mock.calls[0][1]).toBe(chosen);
  });
});
