import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AddStatus } from "./AddStatus";

describe("AddStatus progress bar", () => {
  it("shows no bar when nothing is being added", () => {
    render(<AddStatus adding={null} messages={[]} />);
    expect(screen.queryByTestId("add-progress")).toBeNull();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("sets the bar width to the share of files done", () => {
    render(<AddStatus adding={{ done: 1, total: 4 }} messages={[]} />);
    expect(screen.getByTestId("add-progress")).toHaveStyle({ width: "25%" });
    expect(screen.getByRole("status")).toHaveTextContent("Adding 2 of 4");
  });

  it("rounds the percentage", () => {
    render(<AddStatus adding={{ done: 1, total: 3 }} messages={[]} />);
    expect(screen.getByTestId("add-progress")).toHaveStyle({ width: "33%" });
  });

  it("starts at 0% and never goes past 100%", () => {
    const { rerender } = render(
      <AddStatus adding={{ done: 0, total: 5 }} messages={[]} />,
    );
    expect(screen.getByTestId("add-progress")).toHaveStyle({ width: "0%" });

    rerender(<AddStatus adding={{ done: 9, total: 5 }} messages={[]} />);
    expect(screen.getByTestId("add-progress")).toHaveStyle({ width: "100%" });
  });

  it("removes the bar again when adding finishes and keeps the status region", () => {
    const { rerender } = render(
      <AddStatus adding={{ done: 1, total: 2 }} messages={[]} />,
    );
    const region = screen.getByRole("status");
    expect(screen.getByTestId("add-progress")).toBeInTheDocument();

    rerender(<AddStatus adding={null} messages={[]} />);
    expect(screen.queryByTestId("add-progress")).toBeNull();
    expect(screen.getByRole("status")).toBe(region);
  });
});
