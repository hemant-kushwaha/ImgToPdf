import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PreparedImage } from "@/lib/image/prepare";
import { prepareImage } from "@/lib/image/prepare";
import { buildPdf } from "@/lib/pdf/build";
import { DEFAULT_PDF_SETTINGS, type PdfSettings } from "@/lib/pdf/options";
import { SETTINGS_KEY } from "@/lib/settings";
import { text } from "@/text/en";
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

function addInput(): HTMLInputElement {
  return screen.getByTestId("add-input") as HTMLInputElement;
}

async function addImages(...names: string[]) {
  fireEvent.change(addInput(), { target: { files: names.map(jpeg) } });
  await waitFor(() =>
    expect(screen.getAllByRole("img")).toHaveLength(names.length),
  );
  await waitFor(() => expect(addInput()).not.toBeDisabled());
}

function group(name: string) {
  return within(screen.getByRole("group", { name }));
}

function pressed(groupName: string): string[] {
  return group(groupName)
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map((button) => button.textContent ?? "");
}

function tap(groupName: string, label: string) {
  fireEvent.click(group(groupName).getByRole("button", { name: label }));
}

function createButton(): HTMLButtonElement {
  return screen.getByRole("button", {
    name: text.create.createButton,
  }) as HTMLButtonElement;
}

function nameInput(): HTMLInputElement {
  return screen.getByLabelText(text.create.fileNameLabel) as HTMLInputElement;
}

function stored(): unknown {
  return JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "null");
}

const GROUPS = [
  text.settings.pageSize.legend,
  text.settings.orientation.legend,
  text.settings.margin.legend,
  text.settings.quality.legend,
];

const revokeObjectURL = vi.fn();
const createObjectURL = vi.fn();
let urlCount = 0;

beforeEach(() => {
  localStorage.clear();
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

describe("SettingsPanel inside ImageWorkspace", () => {
  it("shows no settings panel without images", () => {
    render(<ImageWorkspace />);
    expect(screen.queryByText(text.settings.heading)).toBeNull();
    expect(screen.queryByRole("group")).toBeNull();
  });

  it("shows the heading and four groups once there are images", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    expect(screen.getByText(text.settings.heading)).toBeInTheDocument();
    for (const name of GROUPS) {
      expect(screen.getByRole("group", { name })).toBeInTheDocument();
    }
  });

  it("presses A4, Auto, None and Medium with empty storage", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    expect(pressed(text.settings.pageSize.legend)).toEqual(["A4"]);
    expect(pressed(text.settings.orientation.legend)).toEqual(["Auto"]);
    expect(pressed(text.settings.margin.legend)).toEqual(["None"]);
    expect(pressed(text.settings.quality.legend)).toEqual(["Medium"]);
  });

  it("shows settings stored before render as pressed", async () => {
    const chosen: PdfSettings = {
      pageSize: "letter",
      orientation: "landscape",
      margin: "large",
      quality: "high",
    };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(chosen));
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    expect(pressed(text.settings.pageSize.legend)).toEqual(["Letter"]);
    expect(pressed(text.settings.orientation.legend)).toEqual(["Landscape"]);
    expect(pressed(text.settings.margin.legend)).toEqual(["Large"]);
    expect(pressed(text.settings.quality.legend)).toEqual(["High"]);
  });

  it("shows the defaults when storage is corrupt", async () => {
    localStorage.setItem(SETTINGS_KEY, "{broken");
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    expect(pressed(text.settings.pageSize.legend)).toEqual(["A4"]);
    expect(pressed(text.settings.orientation.legend)).toEqual(["Auto"]);
    expect(pressed(text.settings.margin.legend)).toEqual(["None"]);
    expect(pressed(text.settings.quality.legend)).toEqual(["Medium"]);
  });

  it("moves the pressed state on tap and saves the full object", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");

    tap(text.settings.pageSize.legend, "Letter");
    tap(text.settings.orientation.legend, "Landscape");
    tap(text.settings.margin.legend, "Large");
    tap(text.settings.quality.legend, "Small");

    expect(pressed(text.settings.pageSize.legend)).toEqual(["Letter"]);
    expect(pressed(text.settings.orientation.legend)).toEqual(["Landscape"]);
    expect(pressed(text.settings.margin.legend)).toEqual(["Large"]);
    expect(pressed(text.settings.quality.legend)).toEqual(["Small"]);
    expect(stored()).toEqual({
      pageSize: "letter",
      orientation: "landscape",
      margin: "large",
      quality: "small",
    });
  });

  it("gives Create the chosen settings", async () => {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    tap(text.settings.pageSize.legend, "Letter");
    tap(text.settings.margin.legend, "Small");
    tap(text.settings.quality.legend, "High");

    fireEvent.click(createButton());
    await screen.findByRole("link", { name: text.create.download });

    expect(mockBuild).toHaveBeenCalledTimes(1);
    expect(mockBuild.mock.calls[0][1]).toEqual({
      ...DEFAULT_PDF_SETTINGS,
      pageSize: "letter",
      margin: "small",
      quality: "high",
    });
  });

  it("hides Download and revokes the URL when a setting changes", async () => {
    mockBuild.mockResolvedValue(new Blob(["pdf"]));
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    fireEvent.click(createButton());
    await screen.findByRole("link", { name: text.create.download });
    revokeObjectURL.mockClear();

    tap(text.settings.quality.legend, "High");

    expect(
      screen.queryByRole("link", { name: text.create.download }),
    ).toBeNull();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pdf-1");
  });

  it("disables every setting button while building", async () => {
    let finish: (blob: Blob) => void = () => {};
    mockBuild.mockImplementation(
      () =>
        new Promise<Blob>((resolve) => {
          finish = resolve;
        }),
    );
    render(<ImageWorkspace />);
    await addImages("a.jpg");

    fireEvent.click(createButton());
    await waitFor(() => expect(mockBuild).toHaveBeenCalledTimes(1));

    for (const name of GROUPS) {
      const buttons = group(name).getAllByRole("button");
      expect(buttons.length).toBeGreaterThanOrEqual(3);
      for (const button of buttons) expect(button).toBeDisabled();
    }

    await act(async () => finish(new Blob(["pdf"])));
    for (const name of GROUPS) {
      expect(group(name).getAllByRole("button")[0]).not.toBeDisabled();
    }
  });

  it("disables the orientation group when Fit to image is chosen", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    for (const button of group(text.settings.orientation.legend).getAllByRole(
      "button",
    )) {
      expect(button).not.toBeDisabled();
    }

    tap(text.settings.pageSize.legend, "Fit to image");

    for (const button of group(text.settings.orientation.legend).getAllByRole(
      "button",
    )) {
      expect(button).toBeDisabled();
    }
    for (const name of [
      text.settings.pageSize.legend,
      text.settings.margin.legend,
      text.settings.quality.legend,
    ]) {
      for (const button of group(name).getAllByRole("button")) {
        expect(button).not.toBeDisabled();
      }
    }

    tap(text.settings.pageSize.legend, "A4");
    for (const button of group(text.settings.orientation.legend).getAllByRole(
      "button",
    )) {
      expect(button).not.toBeDisabled();
    }
  });

  it("explains why Orientation is off only while Fit to image is chosen", async () => {
    render(<ImageWorkspace />);
    await addImages("a.jpg");
    expect(screen.queryByText(text.settings.fitHint)).toBeNull();

    tap(text.settings.pageSize.legend, "Fit to image");
    expect(screen.getByText(text.settings.fitHint)).toBeInTheDocument();

    tap(text.settings.pageSize.legend, "A4");
    expect(screen.queryByText(text.settings.fitHint)).toBeNull();
  });

  it("keeps the settings after a fresh render but not the file name", async () => {
    const first = render(<ImageWorkspace />);
    await addImages("a.jpg");
    tap(text.settings.pageSize.legend, "Letter");
    tap(text.settings.margin.legend, "Large");
    fireEvent.change(nameInput(), { target: { value: "My secret trip" } });
    first.unmount();

    render(<ImageWorkspace />);
    await addImages("a.jpg");

    expect(pressed(text.settings.pageSize.legend)).toEqual(["Letter"]);
    expect(pressed(text.settings.margin.legend)).toEqual(["Large"]);
    expect(nameInput()).toHaveValue("document-2026-12-02");
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem(SETTINGS_KEY)).not.toContain("secret");
    expect(localStorage.getItem(SETTINGS_KEY)).not.toContain("document");
  });
});
