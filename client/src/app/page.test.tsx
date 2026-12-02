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
});
