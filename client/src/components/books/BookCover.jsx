import { useState } from "react";
import { imageUrl } from "../../api/axios";

const GRADIENTS = [
  "from-brand-700 to-brand-900",
  "from-brand-500 to-brand-800",
  "from-gold-600 to-brand-800",
  "from-brand-800 to-brand-600",
  "from-brand-600 to-gold-600",
];

// رنگ ثابت برای هر عنوان
const pick = (text = "") => {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return GRADIENTS[h % GRADIENTS.length];
};

// انتخاب گرادیان بر اساس عنوان کتاب
export default function BookCover({ book, className = "" }) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl(book.coverImage);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-linear-to-br p-4 text-center
           text-white ${pick(book.title)} ${className}`}
      >
        <div className="flex size-full flex-col items-center justify-center rounded-lg border border-gold-300/50 p-3">
          <p className="line-clamp-4 text-base font-bold leading-relaxed">
            {book.title}
          </p>
          <span className="my-3 h-px w-8 bg-gold-300/70" />
          <p className="line-clamp-2 text-xs text-white/80">{book.author}</p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={book.title}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
