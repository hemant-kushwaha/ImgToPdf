import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { text } from "@/text/en";
import PrivacyPage from "./page";

describe("PrivacyPage", () => {
  it("shows the privacy title as the main heading", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      text.privacy.title,
    );
  });

  it("names Umami Cloud", () => {
    render(<PrivacyPage />);
    expect(screen.getByText(/Umami Cloud/)).toBeInTheDocument();
  });

  it("says files stay on the device and only settings are saved", () => {
    render(<PrivacyPage />);
    expect(screen.getByText(text.privacy.filesStay)).toHaveTextContent(
      /stay on your device/,
    );
    expect(screen.getByText(text.privacy.settingsSaved)).toHaveTextContent(
      /^Only your PDF settings/,
    );
  });

  it("links back to the home page", () => {
    render(<PrivacyPage />);
    expect(
      screen.getByRole("link", { name: text.privacy.backLink }),
    ).toHaveAttribute("href", "/");
  });
});
