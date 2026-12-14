import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Heart, SearchX } from "lucide-react";
import { getBook } from "../../api/books";
import { useWishlist } from "../../hooks/useWishlist";
import { fa } from "../../utils/format";
import BookCover from "../../components/books/BookCover";
import FormatBadge from "../../components/books/FormatBadge";
import BorrowPanel from "../../components/books/BorrowPanel";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/button-styles";

// صفحه جزئیات کتاب که شامل اطلاعات کتاب، وضعیت امانت و رزرو و امکان افزودن به علاقه‌مندی‌ها است
export default function BookDetailPage() {
  const { id } = useParams();
  const wishlist = useWishlist();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["book", id],
    queryFn: () => getBook(id),
    // برای 400/404 تلاش دوباره بی‌فایده است
    retry: (count, err) =>
      !err.response?.status || err.response.status >= 500 ? count < 1 : false,
  });

  const back = (
    <Link
      to="/books"
      className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted hover:text-brand-700"
    >
      <ArrowRight className="size-4" />
      بازگشت به کتاب‌ها
    </Link>
  );

  if (isPending) {
    return (
      <div>
        {back}
        <div className="grid animate-pulse gap-8 md:grid-cols-[260px_1fr]">
          <div className="aspect-2/3 rounded-2xl bg-paper-2" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 rounded bg-paper-2" />
            <div className="h-4 w-1/3 rounded bg-paper-2" />
            <div className="h-32 rounded-2xl bg-paper-2" />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    const status = error.response?.status;
    return (
      <div>
        {back}
        {status === 400 || status === 404 ? (
          <EmptyState
            icon={SearchX}
            title="کتاب پیدا نشد"
            text="ممکن است این کتاب حذف شده باشد یا آدرس درست نباشد."
            action={
              <Link to="/books" className={buttonStyles("outline")}>
                رفتن به فهرست کتاب‌ها
              </Link>
            }
          />
        ) : (
          <ErrorState error={error} onRetry={() => refetch()} />
        )}
      </div>
    );
  }

  const book = data.book;
  const wished = wishlist.has(book._id);

  const meta = [
    ["نویسنده", book.author],
    ["مترجم", book.translator],
    ["ناشر", book.publisher],
    ["زبان", book.language],
    ["دسته‌بندی", book.category],
    ["تعداد صفحه", book.pages ? fa(book.pages) : ""],
    ["شابک", book.isbn, true],
  ].filter(([, value]) => value);

  return (
    <div>
      <title>{`${book.title} | بوک‌یار`}</title>
      {back}
      <div className="grid gap-8 md:grid-cols-[260px_1fr]">
        <div className="mx-auto w-full max-w-65 md:sticky md:top-32 md:self-start">
          <div className="aspect-2/3 overflow-hidden rounded-2xl border border-line shadow-lg shadow-brand-900/10">
            <BookCover book={book} className="size-full" />
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <FormatBadge format={book.format} />
              <span className="text-sm text-muted">{book.category}</span>
            </div>
            <h1 className="text-3xl font-extrabold leading-snug text-brand-800">
              {book.title}
            </h1>
            <p className="mt-1 text-muted">{book.author}</p>

            <button
              type="button"
              onClick={() => wishlist.toggle(book._id)}
              aria-pressed={wished}
              className={`${buttonStyles("outline", "sm")} mt-4`}
            >
              <Heart
                className={`size-4 ${wished ? "fill-red-500 text-red-500" : ""}`}
              />
              {wished ? "در علاقه‌مندی‌هاست" : "افزودن به علاقه‌مندی‌ها"}
            </button>
          </div>

          <BorrowPanel book={book} />

          {book.description && (
            <section>
              <h2 className="mb-2 font-bold text-ink">درباره‌ی کتاب</h2>
              <p className="whitespace-pre-line leading-8 text-muted">
                {book.description}
              </p>
            </section>
          )}

          <section>
            <h2 className="mb-3 font-bold text-ink">مشخصات</h2>
            <dl className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2">
              {meta.map(([label, value, ltr]) => (
                <div
                  key={label}
                  className="flex justify-between gap-4 bg-white px-4 py-3"
                >
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd
                    dir={ltr ? "ltr" : undefined}
                    className="text-sm font-medium text-ink"
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
