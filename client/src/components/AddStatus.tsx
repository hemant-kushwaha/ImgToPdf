import type { AddMessage, ImageListState } from "@/state/images";
import { MAX_IMAGES } from "@/state/images";
import { text } from "@/text/en";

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
  return (
    <div className="flex flex-col gap-2">
      <div role="status" className="text-sm text-gray-700">
        {adding
          ? text.add.adding(
              Math.min(adding.done + 1, adding.total),
              adding.total,
            )
          : null}
      </div>
      {messages.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 text-sm text-red-800">
          {messages.map((message, index) => (
            <li key={index}>{messageText(message)}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
