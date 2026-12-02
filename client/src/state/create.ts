export type PdfResult = {
  blob: Blob;
  url: string;
  bytes: number;
  fileName: string;
};

export type CreateState =
  | { status: "idle" }
  | { status: "building"; page: number; total: number }
  | { status: "ready"; result: PdfResult }
  | { status: "error" };

export type CreateAction =
  | { type: "started"; total: number }
  | { type: "progressed"; page: number; total: number }
  | { type: "succeeded"; result: PdfResult }
  | { type: "failed" }
  | { type: "cleared" };

export const initialCreateState: CreateState = { status: "idle" };

export function createReducer(
  state: CreateState,
  action: CreateAction,
): CreateState {
  switch (action.type) {
    case "started":
      return { status: "building", page: 0, total: action.total };
    case "progressed":
      return { status: "building", page: action.page, total: action.total };
    case "succeeded":
      return { status: "ready", result: action.result };
    case "failed":
      return { status: "error" };
    case "cleared":
      return initialCreateState;
  }
}
