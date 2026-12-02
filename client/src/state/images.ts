import type { PreparedImage } from "@/lib/image/prepare";

export const MAX_IMAGES = 50;

export type AddMessage =
  | { kind: "heic" | "unsupported" | "failed"; fileName: string }
  | { kind: "limit"; refused: number };

export type ImageListState = {
  images: PreparedImage[];
  adding: { done: number; total: number } | null;
  messages: AddMessage[];
};

export type ImageAction =
  | { type: "addStarted"; total: number }
  | { type: "added"; image: PreparedImage }
  | { type: "rejected"; message: AddMessage }
  | { type: "addFinished" }
  | { type: "limitReached"; refused: number }
  | { type: "removed"; id: string };

export const initialImageState: ImageListState = {
  images: [],
  adding: null,
  messages: [],
};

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
      };
    }
  }
}
