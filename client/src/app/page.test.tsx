import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { text } from "@/text/en";
import Home from "./page";

describe("Home", () => {
  it("shows the title from en.ts as the main heading", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      text.home.title,
    );
  });

  it("shows the tagline from en.ts", () => {
    render(<Home />);
    expect(screen.getByText(text.home.tagline)).toBeInTheDocument();
  });

  it("shows the add buttons and the privacy line", () => {
    render(<Home />);
    expect(screen.getByText(text.add.addImages)).toBeInTheDocument();
    expect(screen.getByText(text.add.takePhoto)).toBeInTheDocument();
    expect(screen.getByText(text.add.privacy)).toBeInTheDocument();
  });

  it("shows the how-it-works heading and all three steps on first load", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { name: text.home.stepsHeading }),
    ).toBeInTheDocument();
    expect(text.home.steps).toHaveLength(3);
    for (const step of text.home.steps) {
      expect(screen.getByText(step)).toBeInTheDocument();
    }
  });
});
