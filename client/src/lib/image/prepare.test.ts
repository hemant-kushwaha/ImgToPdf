import { describe, expect, it } from "vitest";
import { fitWithin } from "./prepare";

describe("fitWithin", () => {
  it("scales a large landscape image so the width equals the max", () => {
    expect(fitWithin(4000, 3000, 2400)).toEqual({ width: 2400, height: 1800 });
    expect(fitWithin(5000, 3333, 2400)).toEqual({ width: 2400, height: 1600 });
  });

  it("scales a large portrait image so the height equals the max", () => {
    expect(fitWithin(3000, 4000, 2400)).toEqual({ width: 1800, height: 2400 });
  });

  it("handles squares and never upscales", () => {
    expect(fitWithin(5000, 5000, 2400)).toEqual({ width: 2400, height: 2400 });
    expect(fitWithin(800, 600, 2400)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(2400, 100, 2400)).toEqual({ width: 2400, height: 100 });
  });

  it("never returns less than 1 px", () => {
    expect(fitWithin(100000, 10, 2400)).toEqual({ width: 2400, height: 1 });
    expect(fitWithin(10, 100000, 2400)).toEqual({ width: 1, height: 2400 });
  });
});
