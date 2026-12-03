import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PreparedImage } from "@/lib/image/prepare";
import { prepareImage } from "@/lib/image/prepare";
import { MAX_IMAGES } from "@/state/images";
import { text } from "@/text/en";
import { ImageWorkspace } from "./ImageWorkspace";

vi.mock("@/lib/image/prepare", () => ({
  prepareImage: vi.fn(),
}));

const mockPrepare = vi.mocked(prepareImage);

function ascii(value: string): number[] {
  return Array.from(value, (c) => c.charCodeAt(0));
}

const pad = (n: number) => new Array<number>(n).fill(0);

const HEADERS = {
  jpeg: [0xff, 0xd8, 0xff, 0xe0, ...pad(12)],
  png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...pad(8)],
  webp: [...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WEBPVP8 ")],
  heic: [0, 0, 0, 24, ...ascii("ftypheic"), ...pad(4)],
  gif: [...ascii("GIF89a"), ...pad(10)],
};

function makeFile(name: string, header: number[]): File {
  return new File([new Uint8Array(header)], name);
}

function jpeg(name: string): File {
  return makeFile(name, HEADERS.jpeg);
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

function pick(input: HTMLElement, files: File[]) {
  fireEvent.change(input, { target: { files } });
}

function addInput(): HTMLInputElement {
  return screen.getByTestId("add-input") as HTMLInputElement;
}

function cameraInput(): HTMLInputElement {
  return screen.getByTestId("camera-input") as HTMLInputElement;
}

const revokeObjectURL = vi.fn();

beforeEach(() => {
  mockPrepare.mockReset();
  mockPrepare.mockImplementation(async (file) => preparedFor(file));
  revokeObjectURL.mockReset();
  URL.revokeObjectURL = revokeObjectURL;
});

describe("ImageWorkspace", () => {
  it("shows three thumbnails in pick order and prepares one file at a time in order", async () => {
    render(<ImageWorkspace />);
    const files = [
      makeFile("a.jpg", HEADERS.jpeg),
      makeFile("b.png", HEADERS.png),
      makeFile("c.webp", HEADERS.webp),
    ];
    pick(addInput(), files);

    const imgs = await screen.findAllByRole("img");
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(3));
    expect(imgs).toHaveLength(3);
    expect(screen.getByAltText("Page 1")).toHaveAttribute(
      "src",
      "blob:thumb-a.jpg",
    );
    expect(screen.getByAltText("Page 2")).toHaveAttribute(
      "src",
      "blob:thumb-b.png",
    );
    expect(screen.getByAltText("Page 3")).toHaveAttribute(
      "src",
      "blob:thumb-c.webp",
    );
    expect(mockPrepare.mock.calls.map((call) => call[0].name)).toEqual([
      "a.jpg",
      "b.png",
      "c.webp",
    ]);
  });

  it("shows progress, prepares one file at a time and disables the buttons while adding", async () => {
    const resolvers: Array<(image: PreparedImage) => void> = [];
    mockPrepare.mockImplementation(
      (file) =>
        new Promise<PreparedImage>((resolve) => {
          resolvers.push((image) => resolve({ ...image, id: file.name }));
        }),
    );
    render(<ImageWorkspace />);
    const files = [jpeg("a.jpg"), jpeg("b.jpg")];
    pick(addInput(), files);

    expect(await screen.findByText("Adding 1 of 2")).toBeInTheDocument();
    await waitFor(() => expect(mockPrepare).toHaveBeenCalledTimes(1));
    expect(addInput()).toBeDisabled();
    expect(cameraInput()).toBeDisabled();

    resolvers[0](preparedFor(files[0]));
    await waitFor(() => expect(mockPrepare).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("Adding 2 of 2")).toBeInTheDocument();
    expect(addInput()).toBeDisabled();

    resolvers[1](preparedFor(files[1]));
    await waitFor(() => expect(addInput()).not.toBeDisabled());
    expect(cameraInput()).not.toBeDisabled();
    expect(screen.queryByText(/^Adding/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(2);
  });

  it("shows the HEIC message and still adds the other files", async () => {
    render(<ImageWorkspace />);
    pick(addInput(), [
      jpeg("a.jpg"),
      makeFile("photo.heic", HEADERS.heic),
      jpeg("c.jpg"),
    ]);

    expect(
      await screen.findByText(text.messages.heic("photo.heic")),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
    expect(mockPrepare.mock.calls.map((call) => call[0].name)).toEqual([
      "a.jpg",
      "c.jpg",
    ]);
  });

  it("shows the unsupported message for a file with a GIF header", async () => {
    render(<ImageWorkspace />);
    pick(addInput(), [makeFile("photo.jpg", HEADERS.gif)]);

    expect(
      await screen.findByText(text.messages.unsupported("photo.jpg")),
    ).toBeInTheDocument();
    expect(mockPrepare).not.toHaveBeenCalled();
    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });

  it("shows the failed message when one file cannot be prepared and adds the rest", async () => {
    mockPrepare.mockImplementation(async (file) => {
      if (file.name === "bad.jpg") throw new Error("decode failed");
      return preparedFor(file);
    });
    render(<ImageWorkspace />);
    pick(addInput(), [jpeg("a.jpg"), jpeg("bad.jpg"), jpeg("c.jpg")]);

    expect(
      await screen.findByText(text.messages.failed("bad.jpg")),
    ).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
  });

  it("removes a page, renumbers the rest and revokes its thumbnail URL", async () => {
    render(<ImageWorkspace />);
    pick(addInput(), [jpeg("a.jpg"), jpeg("b.jpg"), jpeg("c.jpg")]);
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(3));

    fireEvent.click(screen.getByRole("button", { name: "Remove page 2" }));

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:thumb-b.jpg");
    expect(screen.getAllByRole("img")).toHaveLength(2);
    expect(screen.getByAltText("Page 1")).toHaveAttribute(
      "src",
      "blob:thumb-a.jpg",
    );
    expect(screen.getByAltText("Page 2")).toHaveAttribute(
      "src",
      "blob:thumb-c.jpg",
    );
    expect(screen.queryByAltText("Page 3")).not.toBeInTheDocument();
  });

  function thumbSources(): Array<string | null> {
    return screen.getAllByRole("img").map((img) => img.getAttribute("src"));
  }

  async function addThree() {
    render(<ImageWorkspace />);
    pick(addInput(), [jpeg("a.jpg"), jpeg("b.jpg"), jpeg("c.jpg")]);
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(3));
  }

  it("moves page 2 earlier, swapping the thumbnails while the page numbers follow", async () => {
    await addThree();

    fireEvent.click(
      screen.getByRole("button", { name: "Move page 2 earlier" }),
    );

    expect(thumbSources()).toEqual([
      "blob:thumb-b.jpg",
      "blob:thumb-a.jpg",
      "blob:thumb-c.jpg",
    ]);
    expect(screen.getByAltText("Page 1")).toHaveAttribute(
      "src",
      "blob:thumb-b.jpg",
    );
    expect(screen.getByAltText("Page 2")).toHaveAttribute(
      "src",
      "blob:thumb-a.jpg",
    );
  });

  it("moves page 1 later to page 2", async () => {
    await addThree();

    fireEvent.click(screen.getByRole("button", { name: "Move page 1 later" }));

    expect(thumbSources()).toEqual([
      "blob:thumb-b.jpg",
      "blob:thumb-a.jpg",
      "blob:thumb-c.jpg",
    ]);
  });

  it("rotates page 1 four times and the thumbnail class goes back to 0", async () => {
    await addThree();
    const classes: Array<string | undefined> = [];

    for (let turn = 0; turn < 4; turn++) {
      fireEvent.click(screen.getByRole("button", { name: "Rotate page 1" }));
      const thumb = screen.getByAltText("Page 1");
      classes.push(
        ["rotate-0", "rotate-90", "rotate-180", "rotate-270"].find((c) =>
          thumb.classList.contains(c),
        ),
      );
    }

    expect(classes).toEqual([
      "rotate-90",
      "rotate-180",
      "rotate-270",
      "rotate-0",
    ]);
    expect(screen.getByAltText("Page 2")).toHaveClass("rotate-0");
  });

  it("removes the right image after a move", async () => {
    await addThree();
    fireEvent.click(
      screen.getByRole("button", { name: "Move page 3 earlier" }),
    );
    // order is now a, c, b
    fireEvent.click(screen.getByRole("button", { name: "Remove page 2" }));

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:thumb-c.jpg");
    expect(thumbSources()).toEqual(["blob:thumb-a.jpg", "blob:thumb-b.jpg"]);
  });

  it("adds 50 of 52 files and shows the limit message for the other 2", async () => {
    render(<ImageWorkspace />);
    const files = Array.from({ length: 52 }, (_, i) => jpeg(`f${i}.jpg`));
    pick(addInput(), files);

    expect(
      await screen.findByText(text.messages.limit(2, MAX_IMAGES), undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES);
    expect(mockPrepare).toHaveBeenCalledTimes(MAX_IMAGES);
  });

  it("adds nothing and shows the limit message once the limit is reached", async () => {
    render(<ImageWorkspace />);
    pick(
      addInput(),
      Array.from({ length: MAX_IMAGES }, (_, i) => jpeg(`f${i}.jpg`)),
    );
    await waitFor(
      () => {
        expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES);
        expect(addInput()).not.toBeDisabled();
      },
      { timeout: 5000 },
    );
    mockPrepare.mockClear();

    pick(addInput(), [jpeg("extra.jpg")]);

    expect(
      await screen.findByText(text.messages.limit(1, MAX_IMAGES)),
    ).toBeInTheDocument();
    expect(mockPrepare).not.toHaveBeenCalled();
    expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES);
  });

  it("does not use up a slot on a rejected file when the limit is near", async () => {
    render(<ImageWorkspace />);
    pick(
      addInput(),
      Array.from({ length: MAX_IMAGES - 1 }, (_, i) => jpeg(`f${i}.jpg`)),
    );
    await waitFor(
      () => {
        expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES - 1);
        expect(addInput()).not.toBeDisabled();
      },
      { timeout: 5000 },
    );
    mockPrepare.mockClear();

    pick(addInput(), [
      makeFile("photo.heic", HEADERS.heic),
      jpeg("x.jpg"),
      jpeg("y.jpg"),
    ]);

    expect(
      await screen.findByText(text.messages.limit(1, MAX_IMAGES)),
    ).toBeInTheDocument();
    expect(
      screen.getByText(text.messages.heic("photo.heic")),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES),
    );
    expect(mockPrepare.mock.calls.map((call) => call[0].name)).toEqual([
      "x.jpg",
    ]);
    expect(screen.queryByText(/^Adding/)).not.toBeInTheDocument();
  });

  it("shows no progress when nothing can be added because the list is full", async () => {
    render(<ImageWorkspace />);
    pick(
      addInput(),
      Array.from({ length: MAX_IMAGES }, (_, i) => jpeg(`f${i}.jpg`)),
    );
    await waitFor(
      () => {
        expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES);
        expect(addInput()).not.toBeDisabled();
      },
      { timeout: 5000 },
    );

    pick(addInput(), [jpeg("a.jpg"), jpeg("b.jpg")]);

    expect(
      await screen.findByText(text.messages.limit(2, MAX_IMAGES)),
    ).toBeInTheDocument();
    expect(screen.queryByText(/^Adding/)).not.toBeInTheDocument();
    expect(addInput()).not.toBeDisabled();
  });

  it("revokes the thumbnail URLs of all remaining pages when unmounted", async () => {
    const { unmount } = render(<ImageWorkspace />);
    pick(addInput(), [jpeg("a.jpg"), jpeg("b.jpg"), jpeg("c.jpg")]);
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(3));
    fireEvent.click(screen.getByRole("button", { name: "Remove page 2" }));
    revokeObjectURL.mockClear();

    unmount();

    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:thumb-a.jpg");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:thumb-c.jpg");
  });

  it("revokes the thumbnail URL and stops adding when unmounted while preparing", async () => {
    const resolvers: Array<() => void> = [];
    mockPrepare.mockImplementation(
      (file) =>
        new Promise<PreparedImage>((resolve) => {
          resolvers.push(() => resolve(preparedFor(file)));
        }),
    );
    const { unmount } = render(<ImageWorkspace />);
    pick(addInput(), [jpeg("a.jpg"), jpeg("b.jpg")]);
    await waitFor(() => expect(resolvers).toHaveLength(1));
    revokeObjectURL.mockClear();

    unmount();
    resolvers[0]();
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:thumb-a.jpg");
    expect(mockPrepare).toHaveBeenCalledTimes(1);
  });

  it("revokes the thumbnail URL of an image dropped at the limit", async () => {
    render(<ImageWorkspace />);
    pick(
      addInput(),
      Array.from({ length: MAX_IMAGES - 1 }, (_, i) => jpeg(`f${i}.jpg`)),
    );
    await waitFor(
      () => {
        expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES - 1);
        expect(addInput()).not.toBeDisabled();
      },
      { timeout: 5000 },
    );

    const resolvers: Array<() => void> = [];
    mockPrepare.mockImplementation(
      (file) =>
        new Promise<PreparedImage>((resolve) => {
          resolvers.push(() => resolve(preparedFor(file)));
        }),
    );
    const first = jpeg("first.jpg");
    const second = jpeg("second.jpg");
    pick(addInput(), [first]);
    await waitFor(() => expect(resolvers).toHaveLength(1));
    pick(addInput(), [second]);
    await waitFor(() => expect(resolvers).toHaveLength(2));

    resolvers[0]();
    await waitFor(() =>
      expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES),
    );
    revokeObjectURL.mockClear();
    resolvers[1]();

    expect(
      await screen.findByText(text.messages.limit(1, MAX_IMAGES)),
    ).toBeInTheDocument();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:thumb-second.jpg");
    expect(screen.getAllByRole("img")).toHaveLength(MAX_IMAGES);
  });

  it("has the right input attributes and shows the privacy line", () => {
    render(<ImageWorkspace />);
    const accept = "image/jpeg,image/png,image/webp";
    expect(cameraInput()).toHaveAttribute("capture", "environment");
    expect(cameraInput()).toHaveAttribute("accept", accept);
    expect(addInput()).toHaveAttribute("accept", accept);
    expect(addInput()).toHaveAttribute("multiple");
    expect(screen.getByText(text.add.privacy)).toBeInTheDocument();
    expect(screen.getByText(text.add.addImages)).toBeInTheDocument();
    expect(screen.getByText(text.add.takePhoto)).toBeInTheDocument();
  });

  it("labels the add button Add more once there are images", async () => {
    render(<ImageWorkspace />);
    pick(addInput(), [jpeg("a.jpg")]);
    expect(await screen.findByText(text.add.addMore)).toBeInTheDocument();
  });

  it("shows the page count and keeps it in step with removals", async () => {
    render(<ImageWorkspace />);
    expect(
      screen.queryByText(text.add.count(0, MAX_IMAGES)),
    ).not.toBeInTheDocument();
    pick(addInput(), [jpeg("a.jpg"), jpeg("b.jpg"), jpeg("c.jpg")]);

    expect(
      await screen.findByText(text.add.count(3, MAX_IMAGES)),
    ).toBeInTheDocument();
    expect(text.add.count(3, MAX_IMAGES)).toBe("3 of 50 pages");

    fireEvent.click(screen.getByRole("button", { name: "Remove page 2" }));
    expect(screen.getByText(text.add.count(2, MAX_IMAGES))).toBeInTheDocument();
    expect(
      screen.queryByText(text.add.count(3, MAX_IMAGES)),
    ).not.toBeInTheDocument();
  });

  it("shows how it works with no images and hides it once an image is added", async () => {
    render(<ImageWorkspace />);
    expect(
      screen.getByRole("heading", { name: text.home.stepsHeading }),
    ).toBeInTheDocument();
    for (const step of text.home.steps) {
      expect(screen.getByText(step)).toBeInTheDocument();
    }
    expect(screen.getByText(text.add.cardHeading)).toBeInTheDocument();

    pick(addInput(), [jpeg("a.jpg")]);
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(1));

    expect(
      screen.queryByRole("heading", { name: text.home.stepsHeading }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText(text.home.steps[0])).not.toBeInTheDocument();
    expect(screen.queryByText(text.add.cardHeading)).not.toBeInTheDocument();
  });

  it("adds no img roles for its icons when there are no images", () => {
    render(<ImageWorkspace />);
    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });

  it("adds no img roles for its icons when images are present", async () => {
    render(<ImageWorkspace />);
    pick(addInput(), [jpeg("a.jpg"), jpeg("b.jpg")]);
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(2));
    await waitFor(() => expect(addInput()).not.toBeDisabled());

    expect(screen.getAllByRole("img")).toHaveLength(
      screen.getAllByAltText(/^Page \d+$/).length,
    );
  });

  it("keeps the same file inputs mounted when the first image lands", async () => {
    render(<ImageWorkspace />);
    const add = addInput();
    const camera = cameraInput();
    add.focus();

    pick(add, [jpeg("a.jpg")]);
    await waitFor(() => expect(screen.getAllByRole("img")).toHaveLength(1));
    await waitFor(() => expect(addInput()).not.toBeDisabled());

    expect(addInput()).toBe(add);
    expect(cameraInput()).toBe(camera);
    expect(add).toBeInTheDocument();
    expect(document.activeElement).toBe(add);
  });
});
