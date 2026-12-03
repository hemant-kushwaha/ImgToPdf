import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { text } from "@/text/en";
import { SiteHeader } from "./SiteHeader";

describe("SiteHeader", () => {
  it("shows the app name as a link to the home page", () => {
    render(<SiteHeader />);
    expect(screen.getByRole("link", { name: text.app.name })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("has no level-1 heading, so each page keeps a single h1", () => {
    render(<SiteHeader />);
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
  });
});
