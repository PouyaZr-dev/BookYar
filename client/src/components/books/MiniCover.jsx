import { BookOpen } from "lucide-react";
import { imageUrl } from "../../api/axios";

// جلد کوچک؛ بدون تصویر فقط آیکون نشان می‌دهد
export default function MiniCover({ book, className = "" }) {
  const src = imageUrl(book.coverImage);
  return (
    <span
      className={`block aspect-[2/3] shrink-0 overflow-hidden rounded-lg bg-brand-50 ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <span className="flex size-full items-center justify-center text-brand-700">
          <BookOpen className="size-5" />
        </span>
      )}
    </span>
  );
}
