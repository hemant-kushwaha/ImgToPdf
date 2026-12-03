import type { AddMessage, ImageListState } from "@/state/images";
import { MAX_IMAGES } from "@/state/images";
import { text } from "@/text/en";
import { AlertIcon } from "./Icons";

function messageText(message: AddMessage): string {
  switch (message.kind) {
    case "heic":
      return text.messages.heic(message.fileName);
    case "unsupported":
      return text.messages.unsupported(message.fileName);
    case "failed":
      return text.messages.failed(message.fileName);
    case "limit":
      return text.messages.limit(message.refused, MAX_IMAGES);
  }
}

type Props = {
  adding: ImageListState["adding"];
  messages: AddMessage[];
};

export function AddStatus({ adding, messages }: Props) {
  const percent = adding
    ? Math.round((Math.min(adding.done, adding.total) / adding.total) * 100)
    : 0;

  return (
    <div
      className={
        adding || messages.length > 0 ? "flex flex-col gap-2" : "contents"
      }
    >
      <div
        role="status"
        className={adding ? "text-sm font-medium text-muted" : "sr-only"}
      >
        {adding
          ? text.add.adding(
              Math.min(adding.done + 1, adding.total),
              adding.total,
            )
          : null}
      </div>
      {adding ? (
        <div
          aria-hidden="true"
          className="h-1.5 w-full overflow-hidden rounded-full bg-line"
        >
          <div
            data-testid="add-progress"
            className="h-full rounded-full bg-accent transition-[width]"
            style={{ width: `${percent}%` }}
          />
        </div>
      ) : null}
      {messages.length > 0 ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-error/30 bg-error-soft p-4 text-error"
        >
          <AlertIcon className="mt-0.5 size-5" />
          <ul className="flex flex-col gap-1 text-sm">
            {messages.map((message, index) => (
              <li key={index}>{messageText(message)}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
