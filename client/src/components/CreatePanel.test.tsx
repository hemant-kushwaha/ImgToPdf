import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PreparedImage } from "@/lib/image/prepare";
import { prepareImage } from "@/lib/image/prepare";
import { buildPdf } from "@/lib/pdf/build";
import { DEFAULT_PDF_SETTINGS } from "@/lib/pdf/options";
import type { CreateState } from "@/state/create";
import { text } from "@/text/en";
import { CreatePanel } from "./CreatePanel";
import { ImageWorkspace } from "./ImageWorkspace";

vi.mock("@/lib/image/prepare", () => ({
  prepareImage: vi.fn(),
}));

vi.mock("@/lib/pdf/build", () => ({
  buildPdf: vi.fn(),
}));

const mockPrepare = vi.mocked(prepareImage);
const mockBuild = vi.mocked(buildPdf);

const JPEG_HEADER = [0xff, 0xd8, 0xff, 0xe0, ...new Array<number>(12).fill(0)];

function jpeg(name: string): File {
  return new File([new Uint8Array(JPEG_HEADER)], name);
}

function preparedFor(file: File): PreparedImage {
  return {
    id: `id-${file.name}`,
    working: new Blob(["w"]),
    thumbUrl: `blob:thumb-${file.name}`,
    width: 100,
    height: 100,
    rotation: 0,
  };
}

function pick(files: File[]) {
  fireEvent.change(screen.getByTestId("add-input"), { target: { files } });
}

function addInput(): HTMLInputElement {
  return screen.getByTestId("add-input") as HTMLInputElement;
}

function cameraInput(): HTMLInputElement {
  return screen.getByTestId("camera-input") as HTMLInputElement;
}

function nameInput(): HTMLInputElement {
  return screen.getByLabelText(text.create.fileNameLabel) as HTMLInputElement;
}

function createButton(): HTMLButtonElement {
  return screen.getByRole("button", {
    name: text.create.createButton,
  }) as HTMLButtonElement;
}

async function addImages(...names: string[]) {
  pick(names.map(jpeg));
  await waitFor(() =>
    expect(screen.getAllByRole("img")).toHaveLength(names.length),
  );
  await waitFor(() => expect(addInput()).not.toBeDisabled());
}

type Deferred = {
  resolve: (blob: Blob) => void;
  reject: (error: Error) => void;
  onProgress: (page: number, total: number) => void;
};

function deferBuild(): Deferred[] {
  const builds: Deferred[] = [];
  mockBuild.mockImplementation(
    (_images, _settings, onProgress) =>
      new Promise<Blob>((resolve, reject) => {
        builds.push({ resolve, reject, onProgress });
      }),
  );
  return builds;
}

const revokeObjectURL = vi.fn();
const createObjectURL = vi.fn();
let urlCount = 0;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 2, 12, 0, 0));
  mockPrepare.mockReset();
  mockPrepare.mockImplementation(async (file) => preparedFor(file));
  mockBuild.mockReset();
  urlCount = 0;
  revokeObjectURL.mockReset();
  createObjectURL.mockReset();
  createObjectURL.mockImplementation(() => `blob:pdf-${++urlCount}`);
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CreatePanel progress bar", () => {
  const image = preparedFor(jpeg("a.jpg"));

  function renderPanel(state: CreateState) {
    return render(
      <CreatePanel
        images={[image]}
        state={state}
        busy={false}
        onCreate={vi.fn()}
        onClear={vi.fn()}
        onDownloaded={vi.fn()}
      />,
    );
  }

  it("shows no bar unless a build is running", () => {
    renderPanel({ status: "idle" });
    expect(screen.queryByTestId("create-progress")).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("sets the bar width to the share of pages built", () => {
    renderPanel({ status: "building", page: 1, total: 4 });
    expect(screen.getByTestId("create-progress")).toHaveStyle({ width: "25%" });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Building page 1 of 4",
    );
  });

  it("starts at 0% and reaches 100%", () => {
    const { rerender } = renderPanel({ status: "building", page: 0, total: 3 });
    expect(screen.getByTestId("create-progress")).toHaveStyle({ width: "0%" });

    rerender(
      <CreatePanel
        images={[image]}
        state={{ status: "building", page: 3, total: 3 }}
        busy={false}
        onCreate={vi.fn()}
        onClear={vi.fn()}
        onDownloaded={vi.fn()}
      />,
    );
    expect(screen.getByTestId("create-progress")).toHaveStyle({
      width: "100%",
    });
  });

  it("keeps the bar at 0% when the total is 0", () => {
    renderPanel({ status: "building", page: 0, total: 0 });
    expect(screen.getByTestId("create-progress")).toHaveStyle({ width: "0%" });
  });
});

describe("CreatePanel inside ImageWorkspace", () => {
  it("shows no Create panel without images", () => {
    render(<ImageWorkspace />);
    expect(screen.queryByLabelText(text.create.fileNameLabel)).toBeNull();
    expect(
      screen.queryByRole("button", { name: text.create.createButton }),
    ).toBeNull();
  });

  it("pre-fills the name with the local date", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    expect(nameInput()).toHaveValue("document-2026-12-02");
  });

  it("shows progress and disables the controls while building", async () => {
    const builds = deferBuild();
    render(<ImageWorkspace />);
    await addImages("a.jpg", "b.jpg");

    fireEvent.click(createButton());
    await waitFor(() => expect(builds).toHaveLength(1));
    act(() => builds[0].onProgress(1, 2));
    expect(screen.getByText("Building page 1 of 2")).toBeInTheDocument();
    act(() => builds[0].onProgress(2, 2));
    expect(screen.getByText("Building page 2 of 2")).toBeInTheDocument();

    expect(createButton()).toBeDisabled();
    expect(nameInput()).toBeDisabled();
    expect(addInput()).toBeDisabled();
    expect(cameraInput()).toBeDisabled();
    for (const button of screen.getAllByRole("button", { name: /^Remove/ })) {
      expect(button).toBeDisabled();
    }

    await act(async () => builds[0].resolve(new Blob(["pdf"])));
  });

  it("disables Create while an image is being added", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    expect(createButton()).not.toBeDisabled();

    const resolvers: Array<() => void> = [];
    mockPrepare.mockImplementation(
      (file) =>
        new Promise<PreparedImage>((resolve) => {
          resolvers.push(() => resolve(preparedFor(file)));
        }),
    );
    pick([jpeg("b.jpg")]);
    await waitFor(() => expect(resolvers).toHaveLength(1));

    expect(addInput()).toBeDisabled();
    expect(createButton()).toBeDisabled();

    await act(async () => resolvers[0]());
    await waitFor(() => expect(createButton()).not.toBeDisabled());
  });

  it("does not start a second build while one is running", async () => {
    const builds = deferBuild();
    render(<ImageWorkspace />);
    await addImages("a.jpg");

    fireEvent.click(createButton());
    fireEvent.click(createButton());
    await waitFor(() => expect(builds).toHaveLength(1));
    expect(mockBuild).toHaveBeenCalledTimes(1);

    await act(async () => builds[0].resolve(new Blob(["pdf"])));
  });

  it("shows the size and a Download link on success and builds in order with the default settings", async () => {
    const builds = deferBuild();
    render(<ImageWorkspace />);
    await addImages("a.jpg", "b.jpg", "c.jpg");

    fireEvent.click(createButton());
    await waitFor(() => expect(builds).toHaveLength(1));
    await act(async () => builds[0].resolve(new Blob([new Uint8Array(1536)])));

    const link = await screen.findByRole("link", {
      name: text.create.download,
    });
    expect(link).toHaveAttribute("href", "blob:pdf-1");
    expect(link).toHaveAttribute("download", "document-2026-12-02.pdf");
    expect(screen.getByText(text.create.size("2 KB"))).toBeInTheDocument();
    expect(screen.getByText(text.create.readyHeading)).toBeInTheDocument();

    expect(mockBuild).toHaveBeenCalledTimes(1);
    const [images, settings] = mockBuild.mock.calls[0];
    expect(images.map((image) => image.id)).toEqual([
      "id-a.jpg",
      "id-b.jpg",
      "id-c.jpg",
    ]);
    expect(settings).toEqual(DEFAULT_PDF_SETTINGS);
    expect(createButton()).not.toBeDisabled();
  });

  it("uses a typed name in the download attribute", async () => {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    render(<ImageWorkspace />);
    await addImages("a.jpg");

    fireEvent.change(nameInput(), { target: { value: "My: trip?" } });
    fireEvent.click(createButton());

    const link = await screen.findByRole("link", {
      name: text.create.download,
    });
    expect(link).toHaveAttribute("download", "My trip.pdf");
    expect(screen.getByText("My trip.pdf")).toBeInTheDocument();
  });

  it("shows the cleaned file name in the success card", async () => {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    render(<ImageWorkspace />);
    await addImages("a.jpg");

    fireEvent.click(createButton());
    await screen.findByRole("link", { name: text.create.download });

    expect(screen.getByText("document-2026-12-02.pdf")).toBeInTheDocument();
  });

  it("finds the file name input by its label and shows the .pdf suffix outside the label", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");

    const input = screen.getByLabelText(text.create.fileNameLabel);
    expect(input).toBe(nameInput());
    expect(input).toHaveValue("document-2026-12-02");
    const suffix = screen.getByText(text.create.fileNameSuffix);
    expect(suffix).toBeInTheDocument();
    expect(suffix.closest("label")).toBeNull();
  });

  it("shows the error and hint on failure and Create works again", async () => {
    mockBuild.mockRejectedValueOnce(new Error("boom"));
    mockBuild.mockResolvedValueOnce(new Blob(["pdf"]));
    render(<ImageWorkspace />);
    await addImages("a.jpg");

    fireEvent.click(createButton());

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(text.create.error);
    expect(alert).toHaveTextContent(text.create.errorHint);
    expect(
      screen.queryByRole("link", { name: text.create.download }),
    ).toBeNull();
    expect(createButton()).not.toBeDisabled();

    fireEvent.click(createButton());

    expect(
      await screen.findByRole("link", { name: text.create.download }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  async function createdPdf() {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    render(<ImageWorkspace />);
    await addImages("a.jpg", "b.jpg");
    fireEvent.click(createButton());
    await screen.findByRole("link", { name: text.create.download });
    revokeObjectURL.mockClear();
  }

  it("hides Download and revokes the URL when the name is edited", async () => {
    await createdPdf();
    fireEvent.change(nameInput(), { target: { value: "other" } });
    expect(
      screen.queryByRole("link", { name: text.create.download }),
    ).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
  });

  it("hides Download and revokes the URL when an image is removed", async () => {
    await createdPdf();
    fireEvent.click(screen.getByRole("button", { name: "Remove page 1" }));
    expect(
      screen.queryByRole("link", { name: text.create.download }),
    ).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
  });

  it("hides Download and revokes the URL when an image is moved", async () => {
    await createdPdf();
    fireEvent.click(screen.getByRole("button", { name: "Move page 1 later" }));
    expect(
      screen.queryByRole("link", { name: text.create.download }),
    ).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
  });

  it("hides Download and revokes the URL when an image is rotated", async () => {
    await createdPdf();
    fireEvent.click(screen.getByRole("button", { name: "Rotate page 1" }));
    expect(
      screen.queryByRole("link", { name: text.create.download }),
    ).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
  });

  it("disables the move and rotate buttons while building", async () => {
    const builds = deferBuild();
    render(<ImageWorkspace />);
    await addImages("a.jpg", "b.jpg");

    fireEvent.click(createButton());
    await waitFor(() => expect(builds).toHaveLength(1));

    const buttons = screen.getAllByRole("button", {
      name: /^(Move page|Rotate page)/,
    });
    expect(buttons).toHaveLength(6);
    for (const button of buttons) {
      expect(button).toBeDisabled();
    }

    await act(async () => builds[0].resolve(new Blob(["pdf"])));
  });

  it("builds with the images in the new order and the rotation set", async () => {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    render(<ImageWorkspace />);
    await addImages("a.jpg", "b.jpg", "c.jpg");

    fireEvent.click(
      screen.getByRole("button", { name: "Move page 3 earlier" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Rotate page 1" }));
    // order is now a (rotated), c, b
    fireEvent.click(createButton());
    await screen.findByRole("link", { name: text.create.download });

    expect(mockBuild).toHaveBeenCalledTimes(1);
    const [images] = mockBuild.mock.calls[0];
    expect(images.map((image) => [image.id, image.rotation])).toEqual([
      ["id-a.jpg", 90],
      ["id-c.jpg", 0],
      ["id-b.jpg", 0],
    ]);
  });

  it("hides Download and revokes the URL when images are added", async () => {
    await createdPdf();
    pick([jpeg("c.jpg")]);
    expect(
      screen.queryByRole("link", { name: text.create.download }),
    ).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(3));
  });

  it("revokes the previous URL when creating again", async () => {
    await createdPdf();
    fireEvent.click(createButton());
    await waitFor(() =>
      expect(
        screen.getByRole("link", { name: text.create.download }),
      ).toHaveAttribute("href", "blob:pdf-2"),
    );
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
  });

  it("revokes the result URL on unmount", async () => {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    const { unmount } = render(<ImageWorkspace />);
    await addImages("a.jpg");
    fireEvent.click(createButton());
    await screen.findByRole("link", { name: text.create.download });
    revokeObjectURL.mockClear();

    unmount();

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
  });

  describe("leave warning", () => {
    function unloadPrevented(): boolean {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    }

    async function downloadedPdf() {
      mockBuild.mockResolvedValue(new Blob(["pdf"]));
      render(<ImageWorkspace />);
      await addImages("a.jpg", "b.jpg");
      fireEvent.click(createButton());
      const link = await screen.findByRole("link", {
        name: text.create.download,
      });
      // jsdom cannot navigate to a download; keep the click from trying.
      link.addEventListener("click", (event) => event.preventDefault());
      return link;
    }

    it("does not warn with no images", () => {
      render(<ImageWorkspace />);
      expect(unloadPrevented()).toBe(false);
    });

    it("warns once images are added", async () => {
      render(<ImageWorkspace />);
      await addImages("a.jpg");
      expect(unloadPrevented()).toBe(true);
    });

    it("stops warning after the PDF is downloaded", async () => {
      const link = await downloadedPdf();
      expect(unloadPrevented()).toBe(true);
      fireEvent.click(link);
      expect(unloadPrevented()).toBe(false);
    });

    it("warns again after a page is rotated", async () => {
      const link = await downloadedPdf();
      fireEvent.click(link);
      expect(unloadPrevented()).toBe(false);
      fireEvent.click(screen.getByRole("button", { name: "Rotate page 1" }));
      expect(unloadPrevented()).toBe(true);
    });

    it("warns again after a page is removed", async () => {
      const link = await downloadedPdf();
      fireEvent.click(link);
      expect(unloadPrevented()).toBe(false);
      fireEvent.click(screen.getByRole("button", { name: "Remove page 1" }));
      expect(unloadPrevented()).toBe(true);
    });
  });

  it("discards a result that finishes after unmount", async () => {
    const builds = deferBuild();
    const { unmount } = render(<ImageWorkspace />);
    await addImages("a.jpg");
    fireEvent.click(createButton());
    await waitFor(() => expect(builds).toHaveLength(1));

    unmount();
    await act(async () => builds[0].resolve(new Blob(["pdf"])));

    expect(createObjectURL).not.toHaveBeenCalled();
  });
});
