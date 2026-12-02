import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { text } from "@/text/en";
import { Footer } from "./Footer";

describe("Footer", () => {
  it("links to the privacy page", () => {
    render(<Footer />);
    expect(
      screen.getByRole("link", { name: text.footer.privacyLink }),
    ).toHaveAttribute("href", "/privacy");
  });
});
