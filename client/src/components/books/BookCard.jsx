import { Link } from "react-router-dom";
import BookCover from "./BookCover";
import FormatBadge from "./FormatBadge";
import WishlistButton from "./WishlistButton";
import { hasDigital, hasPhysical } from "../../utils/books";
import { fa } from "../../utils/format";

// مشخص کردن وضعیت دسترسی کتاب
function Availability({ book }) {
  const lines = [];
  if (hasPhysical(book)) {
    const ok = book.availableQuantity > 0;
    lines.push({
      ok,
      text: ok
        ? `${fa(book.availableQuantity)} نسخه‌ی چاپی موجود`
        : "نسخه‌ی چاپی امانت‌رفته",
    });
  }
  if (hasDigital(book)) {
    lines.push({ ok: true, text: "نسخه‌ی دیجیتال در دسترس" });
  }
  return (
    <ul className="mt-auto space-y-0.5 pt-2 text-xs">
      {lines.map((l) => (
        <li
          key={l.text}
          className={`flex items-center gap-1.5 ${l.ok ? "text-brand-700" : "text-amber-700"}`}
        >
          <span
            className={`size-1.5 rounded-full ${l.ok ? "bg-brand-500" : "bg-amber-500"}`}
          />
          {l.text}
        </li>
      ))}
    </ul>
  );
}

// کامپوننت کارت کتاب
export default function BookCard({ book, wished, onToggleWish }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-lg hover:shadow-brand-900/5">
      <Link
        to={`/books/${book._id}`}
        className="block aspect-2/3 overflow-hidden bg-paper-2"
      >
        <BookCover
          book={book}
          className="size-full transition-transform duration-300 group-hover:scale-105"
        />
      </Link>

      <WishlistButton
        wished={wished}
        onToggle={onToggleWish}
        className="absolute inset-e-2 top-2"
      />

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <FormatBadge format={book.format} />
          <span className="truncate text-xs text-muted">{book.category}</span>
        </div>
        <Link
          to={`/books/${book._id}`}
          className="line-clamp-2 font-bold leading-snug text-ink hover:text-brand-700"
        >
          {book.title}
        </Link>
        <p className="truncate text-sm text-muted">{book.author}</p>
        <Availability book={book} />
      </div>
    </article>
  );
}
