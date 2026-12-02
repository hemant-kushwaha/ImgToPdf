import { describe, expect, it } from "vitest";
import type { PreparedImage } from "@/lib/image/prepare";
import {
  MAX_IMAGES,
  imagesReducer,
  initialImageState,
  roomLeft,
  type ImageAction,
  type ImageListState,
} from "./images";

function image(id: string): PreparedImage {
  return {
    id,
    working: new Blob(["x"]),
    thumbUrl: `blob:${id}`,
    width: 10,
    height: 10,
    rotation: 0,
  };
}

function run(actions: ImageAction[], from = initialImageState): ImageListState {
  return actions.reduce(imagesReducer, from);
}

describe("imagesReducer", () => {
  it("appends added images in the order added, later batches at the end", () => {
    const first = run([
      { type: "addStarted", total: 3 },
      { type: "added", image: image("a") },
      { type: "added", image: image("b") },
      { type: "added", image: image("c") },
      { type: "addFinished" },
    ]);
    expect(first.images.map((i) => i.id)).toEqual(["a", "b", "c"]);
    const second = run(
      [
        { type: "addStarted", total: 1 },
        { type: "added", image: image("d") },
        { type: "addFinished" },
      ],
      first,
    );
    expect(second.images.map((i) => i.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("tracks progress and clears old messages on a new start", () => {
    const withMessage = run([
      { type: "addStarted", total: 1 },
      {
        type: "rejected",
        message: { kind: "failed", fileName: "old.jpg" },
      },
      { type: "addFinished" },
    ]);
    expect(withMessage.messages).toHaveLength(1);

    let state = imagesReducer(withMessage, { type: "addStarted", total: 2 });
    expect(state.messages).toEqual([]);
    expect(state.adding).toEqual({ done: 0, total: 2 });
    state = imagesReducer(state, { type: "added", image: image("a") });
    expect(state.adding).toEqual({ done: 1, total: 2 });
    state = imagesReducer(state, {
      type: "rejected",
      message: { kind: "unsupported", fileName: "x.gif" },
    });
    expect(state.adding).toEqual({ done: 2, total: 2 });
    state = imagesReducer(state, { type: "addFinished" });
    expect(state.adding).toBeNull();
  });

  it("stores heic, unsupported and failed messages with the file name", () => {
    const state = run([
      { type: "addStarted", total: 3 },
      { type: "rejected", message: { kind: "heic", fileName: "a.heic" } },
      { type: "rejected", message: { kind: "unsupported", fileName: "b.gif" } },
      { type: "rejected", message: { kind: "failed", fileName: "c.jpg" } },
    ]);
    expect(state.messages).toEqual([
      { kind: "heic", fileName: "a.heic" },
      { kind: "unsupported", fileName: "b.gif" },
      { kind: "failed", fileName: "c.jpg" },
    ]);
  });

  it("removes only the given id and keeps the order of the rest", () => {
    const state = run([
      { type: "added", image: image("a") },
      { type: "added", image: image("b") },
      { type: "added", image: image("c") },
    ]);
    const removed = imagesReducer(state, { type: "removed", id: "b" });
    expect(removed.images.map((i) => i.id)).toEqual(["a", "c"]);
    expect(imagesReducer(state, { type: "removed", id: "zzz" })).toBe(state);
  });

  it("limitReached shows only the limit message and no progress", () => {
    const withOld = run([
      { type: "addStarted", total: 1 },
      { type: "rejected", message: { kind: "failed", fileName: "old.jpg" } },
      { type: "addFinished" },
    ]);
    const state = imagesReducer(withOld, { type: "limitReached", refused: 3 });
    expect(state.adding).toBeNull();
    expect(state.messages).toEqual([{ kind: "limit", refused: 3 }]);
  });

  it("enforces the 50 image limit", () => {
    expect(roomLeft(initialImageState)).toBe(MAX_IMAGES);
    expect(MAX_IMAGES).toBe(50);
    const actions: ImageAction[] = Array.from(
      { length: MAX_IMAGES },
      (_, i) => ({
        type: "added",
        image: image(`i${i}`),
      }),
    );
    const full = run(actions);
    expect(roomLeft(full)).toBe(0);
    const over = imagesReducer(full, { type: "added", image: image("extra") });
    expect(over.images).toHaveLength(MAX_IMAGES);
    expect(over.images.some((i) => i.id === "extra")).toBe(false);
    expect(over.messages).toEqual([{ kind: "limit", refused: 1 }]);
  });
});
