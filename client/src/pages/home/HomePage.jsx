import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  Bookmark,
  Clock,
  Inbox,
} from "lucide-react";
import { getBooks } from "../../api/books";
import { getMyLoans } from "../../api/loans";
import { getContinueReading } from "../../api/reading";
import { getMyReservations } from "../../api/reservations";
import { useAuth } from "../../hooks/useAuth";
import { usePendingReturns } from "../../hooks/usePendingReturns";
import { useWishlist } from "../../hooks/useWishlist";
import { fa } from "../../utils/format";
import { ACTIVE_STATUSES, MAX_ACTIVE_LOANS } from "../../utils/loans";
import BookCard from "../../components/books/BookCard";
import BookCardSkeleton from "../../components/books/BookCardSkeleton";
import MiniCover from "../../components/books/MiniCover";
import ErrorState from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/button-styles";

const NOTICE_TONES = {
  red: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
  gold: "border-gold-400 bg-gold-300/15 text-ink hover:bg-gold-300/25",
};

function Notice({ to, icon: Icon, tone, children }) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-3 rounded-xl border p-4 text-sm transition-colors ${NOTICE_TONES[tone]}`}
    >
      <Icon className="size-5 shrink-0" />
      <span className="flex-1">{children}</span>
      <ArrowLeft className="size-4 shrink-0" />
    </Link>
  );
}

function Tile({ to, icon: Icon, label, value, hint }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 transition-colors hover:bg-paper"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
        <Icon className="size-5" />
      </span>
      <div>
        <p className="text-xl font-extrabold text-ink">
          {value === undefined ? "…" : fa(value)}
          {hint && (
            <span className="ms-1 text-xs font-normal text-muted">{hint}</span>
          )}
        </p>
        <p className="text-sm text-muted">{label}</p>
      </div>
    </Link>
  );
}

function ReadingMini({ item }) {
  return (
    <Link
      to={`/read/${item.book._id}`}
      className="flex gap-3 rounded-2xl border border-line bg-white p-3 transition-colors hover:bg-paper"
    >
      <MiniCover book={item.book} className="w-14" />
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
        <p className="line-clamp-1 font-bold text-ink">{item.book.title}</p>
        <div className="h-1.5 overflow-hidden rounded-full bg-paper-2">
          <div
            className="h-full rounded-full bg-brand-600"
            style={{ width: `${item.percent}%` }}
          />
        </div>
        <p className="text-xs text-muted">
          {fa(item.percent)}٪ خوانده‌ای · {fa(item.daysLeft)} روز تا پایان امانت
        </p>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const { user, isAdmin } = useAuth();
  const wishlist = useWishlist();
  const pending = usePendingReturns(isAdmin);

  // کلیدهای مشترک با بقیه‌ی صفحه‌ها؛ درخواست تکراری نمی‌رود
  const loansQ = useQuery({
    queryKey: ["my-loans", "active"],
    queryFn: () => getMyLoans({ status: ACTIVE_STATUSES }),
  });
  const resQ = useQuery({
    queryKey: ["reservation", "list"],
    queryFn: getMyReservations,
  });
  const readingQ = useQuery({
    queryKey: ["reading", "list"],
    queryFn: getContinueReading,
  });
  const recentQ = useQuery({
    queryKey: ["books", "recent"],
    queryFn: () => getBooks({ page: 1, limit: 4 }),
  });

  const loans = loansQ.data?.loans ?? [];
  const reservations = resQ.data?.reservations ?? [];
  const reading = readingQ.data?.items ?? [];
  const overdue = loans.filter((l) => l.status === "overdue").length;
  const notified = reservations.filter((r) => r.status === "notified").length;
  const firstName = user.name.trim().split(/\s+/)[0];

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-linear-to-br from-brand-800 to-brand-600 p-6 text-white sm:p-8">
        <h1 className="text-2xl font-extrabold sm:text-3xl">
          سلام {firstName}، خوش آمدی
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-7 text-brand-100">
          کتاب بعدی‌ات را پیدا کن، امانتت را پیگیری کن و مطالعه را از همان‌جا که
          مانده بودی ادامه بده.
        </p>
        <Link
          to="/books"
          className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold-400 px-5 py-2.5 text-sm font-medium text-brand-900 transition-colors hover:bg-gold-300"
        >
          مرور کتاب‌ها
          <ArrowLeft className="size-4" />
        </Link>
      </section>

      {(overdue > 0 || notified > 0 || (isAdmin && pending > 0)) && (
        <div className="space-y-3">
          {overdue > 0 && (
            <Notice to="/my-loans" icon={AlertTriangle} tone="red">
              <b>{fa(overdue)}</b> امانت سررسیدشده داری. لطفاً کتاب را برگردان.
            </Notice>
          )}
          {notified > 0 && (
            <Notice to="/reservations" icon={Clock} tone="gold">
              نوبت <b>{fa(notified)}</b> کتاب رزروشده‌ات رسیده است؛ مهلت امانت
              محدود است.
            </Notice>
          )}
          {isAdmin && pending > 0 && (
            <Notice
              to="/admin/loans?status=return_requested"
              icon={Inbox}
              tone="gold"
            >
              <b>{fa(pending)}</b> درخواست بازگشت منتظر تأیید توست.
            </Notice>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Tile
          to="/my-loans"
          icon={BookMarked}
          label="امانت فعال"
          value={loansQ.data ? loans.length : undefined}
          hint={`از ${fa(MAX_ACTIVE_LOANS)}`}
        />
        <Tile
          to="/reservations"
          icon={Clock}
          label="رزرو فعال"
          value={resQ.data ? reservations.length : undefined}
        />
        <Tile
          to="/reading"
          icon={Bookmark}
          label="در حال مطالعه"
          value={readingQ.data ? reading.length : undefined}
        />
      </div>

      {reading.length > 0 && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-brand-800">ادامه‌ی مطالعه</h2>
            <Link to="/reading" className={buttonStyles("ghost", "sm")}>
              همه
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {reading.slice(0, 2).map((item) => (
              <ReadingMini key={item.loanId} item={item} />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-brand-800">
            تازه‌ترین کتاب‌ها
          </h2>
          <Link to="/books" className={buttonStyles("ghost", "sm")}>
            همه‌ی کتاب‌ها
          </Link>
        </div>
        {recentQ.isPending ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <BookCardSkeleton key={i} />
            ))}
          </div>
        ) : recentQ.isError ? (
          <ErrorState error={recentQ.error} onRetry={() => recentQ.refetch()} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {recentQ.data.books.map((book) => (
              <BookCard
                key={book._id}
                book={book}
                wished={wishlist.has(book._id)}
                onToggleWish={() => wishlist.toggle(book._id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
