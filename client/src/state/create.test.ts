import { describe, expect, it } from "vitest";
import {
  createReducer,
  initialCreateState,
  type CreateState,
  type PdfResult,
} from "./create";

const result: PdfResult = {
  blob: new Blob(["x"]),
  url: "blob:pdf",
  bytes: 1,
  fileName: "a.pdf",
};

describe("createReducer", () => {
  it("starts idle", () => {
    expect(initialCreateState).toEqual({ status: "idle" });
  });

  it("started sets building at page 0 of the total", () => {
    expect(
      createReducer(initialCreateState, { type: "started", total: 3 }),
    ).toEqual({
      status: "building",
      page: 0,
      total: 3,
    });
  });

  it("progressed updates the page", () => {
    const building: CreateState = { status: "building", page: 0, total: 3 };
    expect(
      createReducer(building, { type: "progressed", page: 2, total: 3 }),
    ).toEqual({ status: "building", page: 2, total: 3 });
  });

  it("succeeded sets ready with the result", () => {
    const building: CreateState = { status: "building", page: 3, total: 3 };
    expect(createReducer(building, { type: "succeeded", result })).toEqual({
      status: "ready",
      result,
    });
  });

  it("failed sets error", () => {
    const building: CreateState = { status: "building", page: 1, total: 3 };
    expect(createReducer(building, { type: "failed" })).toEqual({
      status: "error",
    });
  });

  it("cleared returns idle from every state", () => {
    const states: CreateState[] = [
      { status: "idle" },
      { status: "building", page: 1, total: 2 },
      { status: "ready", result },
      { status: "error" },
    ];
    for (const state of states) {
      expect(createReducer(state, { type: "cleared" })).toEqual({
        status: "idle",
      });
    }
  });
});
