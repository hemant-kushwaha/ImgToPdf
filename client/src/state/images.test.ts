import { describe, expect, it } from "vitest";
import type { PreparedImage } from "@/lib/image/prepare";
import {
  MAX_IMAGES,
  dropTarget,
  imagesReducer,
  initialImageState,
  nextRotation,
  roomLeft,
  shouldWarnBeforeLeave,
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

  describe("moved", () => {
    const four = () =>
      run(
        ["a", "b", "c", "d"].map((id) => ({ type: "added", image: image(id) })),
      );
    const ids = (state: ImageListState) => state.images.map((i) => i.id);

    it("puts a middle image earlier and later and keeps the others in order", () => {
      const state = four();
      expect(
        ids(imagesReducer(state, { type: "moved", id: "c", to: 1 })),
      ).toEqual(["a", "c", "b", "d"]);
      expect(
        ids(imagesReducer(state, { type: "moved", id: "b", to: 2 })),
      ).toEqual(["a", "c", "b", "d"]);
      expect(
        ids(imagesReducer(state, { type: "moved", id: "b", to: 3 })),
      ).toEqual(["a", "c", "d", "b"]);
    });

    it("returns the same state for first to 0 and last to the end", () => {
      const state = four();
      expect(imagesReducer(state, { type: "moved", id: "a", to: 0 })).toBe(
        state,
      );
      expect(imagesReducer(state, { type: "moved", id: "d", to: 3 })).toBe(
        state,
      );
    });

    it("clamps a target below 0 or past the end", () => {
      const state = four();
      expect(
        ids(imagesReducer(state, { type: "moved", id: "c", to: -5 })),
      ).toEqual(["c", "a", "b", "d"]);
      expect(
        ids(imagesReducer(state, { type: "moved", id: "b", to: 99 })),
      ).toEqual(["a", "c", "d", "b"]);
      expect(imagesReducer(state, { type: "moved", id: "a", to: -1 })).toBe(
        state,
      );
      expect(imagesReducer(state, { type: "moved", id: "d", to: 99 })).toBe(
        state,
      );
    });

    it("returns the same state for an unknown id", () => {
      const state = four();
      expect(imagesReducer(state, { type: "moved", id: "zzz", to: 1 })).toBe(
        state,
      );
    });

    it("moves first to last and last to first", () => {
      const state = four();
      expect(
        ids(imagesReducer(state, { type: "moved", id: "a", to: 3 })),
      ).toEqual(["b", "c", "d", "a"]);
      expect(
        ids(imagesReducer(state, { type: "moved", id: "d", to: 0 })),
      ).toEqual(["d", "a", "b", "c"]);
    });
  });

  describe("rotated", () => {
    const three = () =>
      run(["a", "b", "c"].map((id) => ({ type: "added", image: image(id) })));

    it("changes only the given id and cycles back to 0 after four turns", () => {
      let state = three();
      const seen: number[] = [];
      for (let turn = 0; turn < 4; turn++) {
        state = imagesReducer(state, { type: "rotated", id: "b" });
        seen.push(state.images[1].rotation);
        expect(state.images[0].rotation).toBe(0);
        expect(state.images[2].rotation).toBe(0);
      }
      expect(seen).toEqual([90, 180, 270, 0]);
    });

    it("returns the same state for an unknown id", () => {
      const state = three();
      expect(imagesReducer(state, { type: "rotated", id: "zzz" })).toBe(state);
    });
  });

  it("nextRotation covers each value", () => {
    expect(nextRotation(0)).toBe(90);
    expect(nextRotation(90)).toBe(180);
    expect(nextRotation(180)).toBe(270);
    expect(nextRotation(270)).toBe(0);
  });

  describe("dropTarget", () => {
    const list = ["a", "b", "c"].map(image);

    it("returns the index of the over image", () => {
      expect(dropTarget(list, "a", "c")).toBe(2);
      expect(dropTarget(list, "c", "a")).toBe(0);
      expect(dropTarget(list, "b", "c")).toBe(2);
    });

    it("returns null for a null over, the same id or an unknown id", () => {
      expect(dropTarget(list, "a", null)).toBeNull();
      expect(dropTarget(list, "b", "b")).toBeNull();
      expect(dropTarget(list, "a", "zzz")).toBeNull();
      expect(dropTarget(list, "zzz", "a")).toBeNull();
    });
  });

  describe("downloaded", () => {
    const downloadedTwo = () =>
      run([
        { type: "added", image: image("a") },
        { type: "added", image: image("b") },
        { type: "downloaded" },
      ]);

    it("starts false and the downloaded action sets it to true", () => {
      expect(initialImageState.downloaded).toBe(false);
      expect(imagesReducer(initialImageState, { type: "downloaded" })).toEqual({
        ...initialImageState,
        downloaded: true,
      });
      expect(downloadedTwo().downloaded).toBe(true);
    });

    it("is reset by added, removed, moved and rotated", () => {
      const added = imagesReducer(downloadedTwo(), {
        type: "added",
        image: image("c"),
      });
      expect(added.downloaded).toBe(false);
      const removed = imagesReducer(downloadedTwo(), {
        type: "removed",
        id: "a",
      });
      expect(removed.downloaded).toBe(false);
      const moved = imagesReducer(downloadedTwo(), {
        type: "moved",
        id: "a",
        to: 1,
      });
      expect(moved.downloaded).toBe(false);
      const rotated = imagesReducer(downloadedTwo(), {
        type: "rotated",
        id: "a",
      });
      expect(rotated.downloaded).toBe(false);
    });
  });

  describe("shouldWarnBeforeLeave", () => {
    it("is false with no images", () => {
      expect(shouldWarnBeforeLeave(initialImageState)).toBe(false);
    });

    it("is true with images that were not downloaded", () => {
      const state = run([{ type: "added", image: image("a") }]);
      expect(shouldWarnBeforeLeave(state)).toBe(true);
    });

    it("is false with images that were downloaded", () => {
      const state = run([
        { type: "added", image: image("a") },
        { type: "downloaded" },
      ]);
      expect(shouldWarnBeforeLeave(state)).toBe(false);
    });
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
