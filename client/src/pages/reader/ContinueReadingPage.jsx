import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Bookmark } from "lucide-react";
import { getContinueReading } from "../../api/reading";
import { fa, formatDate } from "../../utils/format";
import BookCover from "../../components/books/BookCover";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/button-styles";

function ReadingCard({ item }) {
  const { book } = item;
  const started = item.percent > 0;
  const soon = item.daysLeft <= 3;

  //   کامپوننت برای نمایش کارت ادامه‌ی مطالعه با اطلاعات کتاب و پیشرفت مطالعه
  return (
    <article className="flex gap-4 rounded-2xl border border-line bg-white p-4">
      <Link
        to={`/books/${book._id}`}
        className="block aspect-2/3 w-20 shrink-0 overflow-hidden rounded-xl bg-paper-2 sm:w-24"
      >
        <BookCover book={book} className="size-full" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="min-w-0">
          <Link
            to={`/books/${book._id}`}
            className="line-clamp-2 font-bold leading-snug text-ink hover:text-brand-700"
          >
            {book.title}
          </Link>
          <p className="truncate text-sm text-muted">{book.author}</p>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>
              {item.totalPages > 0
                ? `صفحه‌ی ${fa(item.lastPage)} از ${fa(item.totalPages)}`
                : `صفحه‌ی ${fa(item.lastPage)}`}
            </span>
            <span>{fa(item.percent)}٪</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-paper-2">
            <div
              className="h-full rounded-full bg-brand-600"
              style={{ width: `${item.percent}%` }}
            />
          </div>
        </div>

        <div className="space-y-0.5 text-xs">
          <p className={soon ? "font-medium text-amber-700" : "text-muted"}>
            {item.daysLeft === 0
              ? "امروز آخرین روز امانت است"
              : `${fa(item.daysLeft)} روز تا پایان امانت`}
          </p>
          <p className="text-muted">
            {item.lastReadAt
              ? `آخرین مطالعه: ${formatDate(item.lastReadAt)}`
              : "هنوز شروع نکرده‌ای"}
          </p>
        </div>

        <Link
          to={`/read/${book._id}`}
          className={`${buttonStyles("primary", "sm")} mt-auto self-start`}
        >
          <BookOpen className="size-4" />
          {started ? "ادامه‌ی مطالعه" : "شروع مطالعه"}
        </Link>
      </div>
    </article>
  );
}

// صفحه‌ای برای نمایش کتاب‌هایی که کاربر در حال مطالعه‌ی آن‌ها است و امکان ادامه‌ی مطالعه را فراهم می‌کند
export default function ContinueReadingPage() {
  const q = useQuery({
    queryKey: ["reading", "list"],
    queryFn: getContinueReading,
  });
  const items = q.data?.items ?? [];

  //   استفاده از useQuery برای دریافت لیست کتاب‌هایی که کاربر در حال مطالعه‌ی آن‌ها است و مدیریت وضعیت بارگذاری، خطا و نمایش مناسب
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-800">ادامه‌ی مطالعه</h1>

      {q.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-line bg-white"
            />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="کتابی برای ادامه‌ی مطالعه نداری"
          text="یک کتاب دیجیتال امانت بگیر تا اینجا نمایش داده شود."
          action={
            <Link
              to="/books?format=digital"
              className={buttonStyles("primary")}
            >
              مرور کتاب‌های دیجیتال
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <ReadingCard key={item.loanId} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
