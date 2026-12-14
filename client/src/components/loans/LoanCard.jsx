import { Link } from "react-router-dom";
import { BookOpen, CalendarClock, RefreshCw, Undo2 } from "lucide-react";
import BookCover from "../books/BookCover";
import FormatBadge from "../books/FormatBadge";
import LoanStatusBadge from "./loanStatusBadge";
import Button from "../ui/Button";
import { buttonStyles } from "../ui/button-styles";
import { daysUntil, fa, formatDate, isPast } from "../../utils/format";

const TONES = {
  ok: "text-brand-700",
  warn: "text-amber-700",
  danger: "text-red-600",
};

// متن و رنگ وضعیت موعد
function dueInfo(loan) {
  const days = daysUntil(loan.dueDate);
  if (loan.type === "digital") {
    if (isPast(loan.dueDate)) {
      return { text: "مهلت امانت تمام شده است", tone: "danger" };
    }
  } else if (loan.status === "overdue" || isPast(loan.dueDate)) {
    return { text: `${fa(Math.max(1, -days))} روز تأخیر`, tone: "danger" };
  }
  if (days <= 0) return { text: "امروز موعد است", tone: "warn" };
  return { text: `${fa(days)} روز مانده`, tone: days <= 3 ? "warn" : "ok" };
}

export default function LoanCard({
  loan,
  renewing,
  returning,
  onRenew,
  onRequestReturn,
}) {
  const book = loan.book ?? { title: "کتاب حذف‌شده", author: "" };
  const digital = loan.type === "digital";
  const active = loan.status !== "returned";
  const expired = isPast(loan.dueDate);

  const canRenew =
    loan.status === "borrowed" && loan.renewCount < 1 && (digital || !expired);
  const canRequestReturn =
    !digital && (loan.status === "borrowed" || loan.status === "overdue");
  const canRead = digital && active && !expired && Boolean(loan.book);

  const due = active ? dueInfo(loan) : null;
  const percent = loan.progress?.percent ?? 0;
  const busy = renewing || returning;

  const cover = <BookCover book={book} className="size-full" />;
  const coverBox =
    "block aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-xl bg-paper-2 sm:w-24";

  return (
    <article className="flex gap-4 rounded-2xl border border-line bg-white p-4">
      {loan.book ? (
        <Link to={`/books/${loan.book._id}`} className={coverBox}>
          {cover}
        </Link>
      ) : (
        <div className={coverBox}>{cover}</div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {loan.book ? (
              <Link
                to={`/books/${loan.book._id}`}
                className="line-clamp-2 font-bold leading-snug text-ink hover:text-brand-700"
              >
                {book.title}
              </Link>
            ) : (
              <p className="font-bold text-muted">{book.title}</p>
            )}
            {book.author && (
              <p className="truncate text-sm text-muted">{book.author}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <FormatBadge format={loan.type} />
            <LoanStatusBadge status={loan.status} />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
          <div>
            <dt className="text-xs text-muted">تاریخ امانت</dt>
            <dd className="text-ink">{formatDate(loan.issueDate)}</dd>
          </div>
          {active ? (
            <div>
              <dt className="text-xs text-muted">موعد بازگشت</dt>
              <dd className="text-ink">{formatDate(loan.dueDate)}</dd>
            </div>
          ) : (
            <div>
              <dt className="text-xs text-muted">تاریخ بازگشت</dt>
              <dd className="text-ink">{formatDate(loan.returnDate)}</dd>
            </div>
          )}
        </dl>

        {due && (
          <p
            className={`flex items-center gap-1.5 text-sm font-medium ${TONES[due.tone]}`}
          >
            <CalendarClock className="size-4" />
            {due.text}
            {loan.renewCount > 0 && (
              <span className="text-xs font-normal text-muted">
                (یک‌بار تمدید شده)
              </span>
            )}
          </p>
        )}

        {digital && active && (
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted">
              <span>پیشرفت مطالعه</span>
              <span>{fa(percent)}٪</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-paper-2">
              <div
                className="h-full rounded-full bg-brand-600 transition-all"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}

        {loan.status === "return_requested" && (
          <p className="text-sm text-muted">
            کتاب را به کتابخانه تحویل بده تا کتابدار بازگشت را تأیید کند.
          </p>
        )}

        {(canRead || canRenew || canRequestReturn) && (
          <div className="mt-auto flex flex-wrap gap-2">
            {canRead && (
              <Link
                to={`/read/${loan.book._id}`}
                className={buttonStyles("primary", "sm")}
              >
                <BookOpen className="size-4" />
                {percent > 0 ? "ادامه‌ی مطالعه" : "شروع مطالعه"}
              </Link>
            )}
            {canRenew && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                loading={renewing}
                onClick={() => onRenew(loan)}
              >
                {!renewing && <RefreshCw className="size-4" />}
                تمدید ۷ روزه
              </Button>
            )}
            {canRequestReturn && (
              <Button
                variant="outline"
                size="sm"
                disabled={busy}
                loading={returning}
                onClick={() => onRequestReturn(loan)}
              >
                {!returning && <Undo2 className="size-4" />}
                درخواست بازگشت
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
