import type { PreparedImage, Rotation } from "@/lib/image/prepare";

export const MAX_IMAGES = 50;

export type AddMessage =
  | { kind: "heic" | "unsupported" | "failed"; fileName: string }
  | { kind: "limit"; refused: number };

export type ImageListState = {
  images: PreparedImage[];
  adding: { done: number; total: number } | null;
  messages: AddMessage[];
  // True once the current list has been downloaded as a PDF. Any change to the
  // list sets it back to false.
  downloaded: boolean;
};

export type ImageAction =
  | { type: "addStarted"; total: number }
  | { type: "added"; image: PreparedImage }
  | { type: "rejected"; message: AddMessage }
  | { type: "addFinished" }
  | { type: "limitReached"; refused: number }
  | { type: "removed"; id: string }
  | { type: "moved"; id: string; to: number }
  | { type: "rotated"; id: string }
  | { type: "downloaded" };

export const initialImageState: ImageListState = {
  images: [],
  adding: null,
  messages: [],
  downloaded: false,
};

export function shouldWarnBeforeLeave(state: ImageListState): boolean {
  return state.images.length > 0 && !state.downloaded;
}

export function nextRotation(r: Rotation): Rotation {
  switch (r) {
    case 0:
      return 90;
    case 90:
      return 180;
    case 180:
      return 270;
    case 270:
      return 0;
  }
}

// The index a dragged image should move to, or null when nothing changes.
export function dropTarget(
  images: PreparedImage[],
  activeId: string,
  overId: string | null,
): number | null {
  if (overId === null || overId === activeId) return null;
  const from = images.findIndex((image) => image.id === activeId);
  const to = images.findIndex((image) => image.id === overId);
  if (from === -1 || to === -1) return null;
  return to;
}

export function roomLeft(state: ImageListState): number {
  return Math.max(0, MAX_IMAGES - state.images.length);
}

function progress(adding: ImageListState["adding"]): ImageListState["adding"] {
  return adding ? { ...adding, done: adding.done + 1 } : adding;
}

export function imagesReducer(
  state: ImageListState,
  action: ImageAction,
): ImageListState {
  switch (action.type) {
    case "addStarted":
      return {
        ...state,
        messages: [],
        adding: { done: 0, total: action.total },
      };
    case "added": {
      // Last-resort guard: useImageList refuses images before dispatching
      // "added" when the list is full. If this is ever reached the image is
      // dropped here, so the caller must revoke its thumbUrl.
      if (state.images.length >= MAX_IMAGES) {
        return {
          ...state,
          adding: progress(state.adding),
          messages: [...state.messages, { kind: "limit", refused: 1 }],
        };
      }
      return {
        ...state,
        images: [...state.images, action.image],
        adding: progress(state.adding),
        downloaded: false,
      };
    }
    case "rejected":
      return {
        ...state,
        messages: [...state.messages, action.message],
        adding: progress(state.adding),
      };
    case "addFinished":
      return { ...state, adding: null };
    case "limitReached":
      return {
        ...state,
        adding: null,
        messages: [{ kind: "limit", refused: action.refused }],
      };
    case "removed": {
      if (!state.images.some((image) => image.id === action.id)) return state;
      return {
        ...state,
        images: state.images.filter((image) => image.id !== action.id),
        downloaded: false,
      };
    }
    case "moved": {
      const from = state.images.findIndex((image) => image.id === action.id);
      if (from === -1) return state;
      const to = Math.min(Math.max(action.to, 0), state.images.length - 1);
      if (to === from) return state;
      const images = state.images.filter((image) => image.id !== action.id);
      images.splice(to, 0, state.images[from]);
      return { ...state, images, downloaded: false };
    }
    case "rotated": {
      if (!state.images.some((image) => image.id === action.id)) return state;
      return {
        ...state,
        images: state.images.map((image) =>
          image.id === action.id
            ? { ...image, rotation: nextRotation(image.rotation) }
            : image,
        ),
        downloaded: false,
      };
    }
    case "downloaded":
      return { ...state, downloaded: true };
  }
}
