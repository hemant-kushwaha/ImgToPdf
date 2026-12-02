import Image from "next/image";
import type { PreparedImage } from "@/lib/image/prepare";
import { text } from "@/text/en";

type Props = {
  images: PreparedImage[];
  onRemove: (id: string) => void;
  disabled?: boolean;
};

export function ImageGrid({ images, onRemove, disabled = false }: Props) {
  if (images.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {images.map((image, index) => (
        <li
          key={image.id}
          className="relative overflow-hidden rounded-lg border border-gray-300 bg-gray-50"
        >
          <Image
            src={image.thumbUrl}
            alt={text.grid.page(index + 1)}
            width={image.width}
            height={image.height}
            unoptimized
            className="aspect-square w-full object-contain"
          />
          <span className="absolute left-2 top-2 rounded-full bg-gray-900 px-2 py-0.5 text-sm font-semibold text-white">
            {index + 1}
          </span>
          <button
            type="button"
            onClick={() => onRemove(image.id)}
            disabled={disabled}
            aria-label={text.grid.removePage(index + 1)}
            className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-full bg-white text-lg font-bold text-gray-900 shadow disabled:cursor-not-allowed disabled:opacity-50"
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}
