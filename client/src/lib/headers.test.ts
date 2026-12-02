import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { UMAMI_SCRIPT_SRC } from "./analytics";

// Vitest runs from the client folder.
const raw = readFileSync(resolve(process.cwd(), "public/_headers"), "utf8");

function headerValue(name: string): string | undefined {
  const line = raw
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.toLowerCase().startsWith(`${name.toLowerCase()}:`));
  return line?.slice(line.indexOf(":") + 1).trim();
}

function directive(name: string): string[] {
  const csp = headerValue("Content-Security-Policy") ?? "";
  const part = csp
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${name} `));
  return part ? part.split(/\s+/).slice(1) : [];
}

describe("public/_headers", () => {
  it("applies to every path", () => {
    expect(raw.split("\n")[0].trim()).toBe("/*");
  });

  it("limits connect-src to this site and the two Umami hosts", () => {
    expect(directive("connect-src").sort()).toEqual(
      [
        "'self'",
        "https://api-gateway.umami.dev",
        "https://cloud.umami.is",
      ].sort(),
    );
  });

  it("lets the Umami script origin load", () => {
    expect(directive("script-src")).toContain(new URL(UMAMI_SCRIPT_SRC).origin);
  });

  it("never allows every source with a bare star", () => {
    const csp = headerValue("Content-Security-Policy") ?? "";
    expect(csp).not.toBe("");
    for (const source of csp.split(/[\s;]+/)) {
      expect(source).not.toBe("*");
    }
  });

  it("sets the other security headers", () => {
    expect(headerValue("X-Content-Type-Options")).toBe("nosniff");
    expect(headerValue("Referrer-Policy")).toBeTruthy();
    expect(headerValue("Permissions-Policy")).toBeTruthy();
  });

  it("does not block the camera", () => {
    expect(headerValue("Permissions-Policy")).not.toContain("camera");
  });
});
