import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { PreparedImage, Rotation } from "@/lib/image/prepare";
import { ImageGrid } from "./ImageGrid";

function image(id: string, rotation: Rotation = 0): PreparedImage {
  return {
    id,
    working: new Blob(["w"]),
    thumbUrl: `blob:${id}`,
    width: 100,
    height: 100,
    rotation,
  };
}

function setup(
  images: PreparedImage[] = [image("a"), image("b"), image("c")],
  disabled = false,
) {
  const onRemove = vi.fn();
  const onMove = vi.fn();
  const onRotate = vi.fn();
  render(
    <ImageGrid
      images={images}
      onRemove={onRemove}
      onMove={onMove}
      onRotate={onRotate}
      disabled={disabled}
    />,
  );
  return { onRemove, onMove, onRotate };
}

function button(name: string): HTMLButtonElement {
  return screen.getByRole("button", { name }) as HTMLButtonElement;
}

describe("ImageGrid", () => {
  it("renders nothing without images", () => {
    const { container } = render(
      <ImageGrid
        images={[]}
        onRemove={vi.fn()}
        onMove={vi.fn()}
        onRotate={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("gives each card a move earlier, move later and rotate button", () => {
    setup();
    for (const n of [1, 2, 3]) {
      expect(button(`Move page ${n} earlier`)).toBeInTheDocument();
      expect(button(`Move page ${n} later`)).toBeInTheDocument();
      expect(button(`Rotate page ${n}`)).toBeInTheDocument();
      expect(button(`Remove page ${n}`)).toBeInTheDocument();
    }
  });

  it("disables move earlier on page 1 and move later on the last page", () => {
    setup();
    expect(button("Move page 1 earlier")).toBeDisabled();
    expect(button("Move page 1 later")).not.toBeDisabled();
    expect(button("Move page 2 earlier")).not.toBeDisabled();
    expect(button("Move page 2 later")).not.toBeDisabled();
    expect(button("Move page 3 earlier")).not.toBeDisabled();
    expect(button("Move page 3 later")).toBeDisabled();
  });

  it("disables both move buttons for a single page", () => {
    setup([image("a")]);
    expect(button("Move page 1 earlier")).toBeDisabled();
    expect(button("Move page 1 later")).toBeDisabled();
    expect(button("Rotate page 1")).not.toBeDisabled();
  });

  it("calls onMove and onRotate with the id and the neighbouring index", () => {
    const { onMove, onRotate } = setup();

    fireEvent.click(button("Move page 2 earlier"));
    expect(onMove).toHaveBeenLastCalledWith("b", 0);
    fireEvent.click(button("Move page 2 later"));
    expect(onMove).toHaveBeenLastCalledWith("b", 2);
    fireEvent.click(button("Rotate page 3"));
    expect(onRotate).toHaveBeenCalledTimes(1);
    expect(onRotate).toHaveBeenCalledWith("c");
    expect(onMove).toHaveBeenCalledTimes(2);
  });

  it("puts the rotate class for its rotation on each thumbnail", () => {
    setup([image("a", 0), image("b", 90), image("c", 180), image("d", 270)]);
    expect(screen.getByAltText("Page 1")).toHaveClass("rotate-0");
    expect(screen.getByAltText("Page 2")).toHaveClass("rotate-90");
    expect(screen.getByAltText("Page 3")).toHaveClass("rotate-180");
    expect(screen.getByAltText("Page 4")).toHaveClass("rotate-270");
  });

  it("turns off every button when disabled", () => {
    const { onMove, onRotate, onRemove } = setup(undefined, true);
    const buttons = screen
      .getAllByRole("button")
      .filter((el) => !el.getAttribute("aria-label")?.startsWith("Drag page"));
    expect(buttons).toHaveLength(12);
    for (const el of buttons) {
      expect(el).toBeDisabled();
      fireEvent.click(el);
    }
    expect(onMove).not.toHaveBeenCalled();
    expect(onRotate).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
  });

  it("shows the grab cursor on the drag handle only while enabled", () => {
    const { unmount } = render(
      <ImageGrid
        images={[image("a")]}
        onRemove={vi.fn()}
        onMove={vi.fn()}
        onRotate={vi.fn()}
      />,
    );
    expect(button("Drag page 1")).toHaveClass("cursor-grab");
    unmount();

    setup([image("a")], true);
    expect(button("Drag page 1")).not.toHaveClass("cursor-grab");
  });

  it("gives each drag handle its page label", () => {
    setup();
    for (const n of [1, 2, 3]) {
      expect(button(`Drag page ${n}`)).toBeInTheDocument();
    }
  });
});
