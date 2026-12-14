import { Link } from "react-router-dom";
import { Hourglass, Library } from "lucide-react";
import BookCover from "../books/BookCover";
import Button from "../ui/Button";
import { HOLD_HOURS_TEXT } from "./constants";
import { fa, formatDate, formatDateTime, hoursUntil } from "../../utils/format";

export default function ReservationCard({
  reservation,
  borrowing,
  cancelling,
  onBorrow,
  onCancel,
}) {
  const { book } = reservation;
  const notified = reservation.status === "notified";
  const hours = notified ? hoursUntil(reservation.expiresAt) : 0;
  const busy = borrowing || cancelling;

  return (
    <article
      className={`flex gap-4 rounded-2xl border bg-white p-4 ${
        notified ? "border-gold-400 ring-1 ring-gold-400/40" : "border-line"
      }`}
    >
      <Link
        to={`/books/${book._id}`}
        className="block aspect-2/3 w-20 shrink-0 overflow-hidden rounded-xl bg-paper-2 sm:w-24"
      >
        <BookCover book={book} className="size-full" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/books/${book._id}`}
              className="line-clamp-2 font-bold leading-snug text-ink hover:text-brand-700"
            >
              {book.title}
            </Link>
            <p className="truncate text-sm text-muted">{book.author}</p>
          </div>
          <span
            className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
              notified
                ? "bg-gold-300/25 text-gold-600"
                : "bg-brand-50 text-brand-700"
            }`}
          >
            {notified ? "نوبت توست" : "در صف انتظار"}
          </span>
        </div>

        {notified ? (
          <div className="rounded-xl bg-gold-300/15 p-3 text-sm leading-7 text-ink">
            <p className="flex items-center gap-1.5 font-medium text-gold-600">
              <Library className="size-4" />
              یک نسخه برایت نگه داشته شده است
            </p>
            <p className="mt-1 text-muted">
              مهلت تا{" "}
              <b className="text-ink">
                {formatDateTime(reservation.expiresAt)}
              </b>{" "}
              (حدود {fa(hours)} ساعت دیگر). {HOLD_HOURS_TEXT}
            </p>
          </div>
        ) : (
          <div className="rounded-xl bg-paper p-3 text-sm leading-7">
            <p className="flex items-center gap-1.5 font-medium text-brand-800">
              <Hourglass className="size-4" />
              جایگاه تو در صف: {fa(reservation.position)}
            </p>
            <p className="text-muted">
              به‌محض آزاد شدن یک نسخه، ۴۸ ساعت برایت نگه داشته می‌شود.
            </p>
          </div>
        )}

        <p className="text-xs text-muted">
          تاریخ ثبت رزرو: {formatDate(reservation.createdAt)}
        </p>

        <div className="mt-auto flex flex-wrap gap-2">
          {notified && (
            <Button
              size="sm"
              disabled={busy}
              loading={borrowing}
              onClick={() => onBorrow(reservation)}
            >
              امانت چاپی
            </Button>
          )}
          <Button
            variant="danger"
            size="sm"
            disabled={busy}
            loading={cancelling}
            onClick={() => onCancel(reservation)}
          >
            لغو رزرو
          </Button>
        </div>
      </div>
    </article>
  );
}
