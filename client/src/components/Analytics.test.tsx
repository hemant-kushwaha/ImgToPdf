import { render } from "@testing-library/react";
import type { ScriptHTMLAttributes } from "react";
import { describe, expect, it, vi } from "vitest";
import { Analytics } from "./Analytics";

vi.mock("next/script", () => ({
  default: (props: ScriptHTMLAttributes<HTMLScriptElement>) => (
    <script {...props} />
  ),
}));

describe("Analytics", () => {
  it("renders nothing without a website id", () => {
    const { container } = render(<Analytics />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing for an empty website id", () => {
    const { container } = render(<Analytics websiteId="" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders one Umami script with the website id", () => {
    const { container } = render(<Analytics websiteId="site-1" />);
    const scripts = container.querySelectorAll("script");
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toHaveAttribute(
      "src",
      "https://cloud.umami.is/script.js",
    );
    expect(scripts[0]).toHaveAttribute("data-website-id", "site-1");
  });
});
