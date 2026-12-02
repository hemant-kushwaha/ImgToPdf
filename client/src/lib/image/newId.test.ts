import { afterEach, describe, expect, it, vi } from "vitest";
import { newId } from "./newId";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("newId", () => {
  it("returns a non-empty string and two calls differ", () => {
    const a = newId();
    const b = newId();
    expect(typeof a).toBe("string");
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });

  it("still works when crypto.randomUUID is undefined", () => {
    vi.stubGlobal("crypto", {
      getRandomValues: crypto.getRandomValues.bind(crypto),
    });
    const a = newId();
    const b = newId();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(b);
  });

  it("still works when crypto.getRandomValues is also undefined", () => {
    vi.stubGlobal("crypto", {});
    const a = newId();
    const b = newId();
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});
