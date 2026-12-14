import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { BookOpen, Library } from "lucide-react";
import { borrowBook, getMyLoans } from "../../api/loans";
import {
  cancelReservation,
  createReservation,
  getBookReservation,
} from "../../api/reservations";
import { errorText } from "../../utils/errors";
import { fa, formatDate, formatDateTime } from "../../utils/format";
import { hasDigital, hasPhysical } from "../../utils/books";
import Button from "../ui/Button";
import { buttonStyles } from "../ui/button-styles";

// منطق امانت ،رزرو و نمایش وضعیت دسترسی به کتاب‌ها در این کامپوننت پیاده‌سازی شده است.

const ACTIVE = "borrowed,return_requested,overdue";

const LOAN_STATUS = {
  borrowed: "این کتاب در امانت توست.",
  return_requested: "درخواست بازگشت ثبت شده و منتظر تأیید کتابدار است.",
  overdue: "موعد بازگشت گذشته است؛ لطفاً کتاب را برگردان.",
};

function Block({ icon: Icon, title, children }) {
  return (
    <div className="rounded-xl border border-line bg-paper p-4">
      <div className="mb-3 flex items-center gap-2 font-semibold text-brand-800">
        <Icon className="size-4" />
        {title}
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export default function BorrowPanel({ book }) {
  const qc = useQueryClient();
  const physical = hasPhysical(book);
  const digital = hasDigital(book);

  const loansQ = useQuery({
    queryKey: ["my-loans", "active"],
    queryFn: () => getMyLoans({ status: ACTIVE }),
  });
  const resQ = useQuery({
    queryKey: ["reservation", "book", book._id],
    queryFn: () => getBookReservation(book._id),
    enabled: physical,
  });

  const myLoans = (loansQ.data?.loans ?? []).filter(
    (l) => l.book?._id === book._id,
  );
  const physicalLoan = myLoans.find((l) => l.type === "physical");
  const digitalLoan = myLoans.find((l) => l.type === "digital");
  const reservation = resQ.data?.reservation ?? null;
  const queueLength = resQ.data?.queueLength ?? 0;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["book", book._id] });
    qc.invalidateQueries({ queryKey: ["books"] });
    qc.invalidateQueries({ queryKey: ["my-loans"] });
    qc.invalidateQueries({ queryKey: ["reservation"] });
  };
  const onError = (err) => toast.error(errorText(err));

  const borrow = useMutation({
    mutationFn: (type) => borrowBook(book._id, type),
    onSuccess: (_d, type) => {
      toast.success(
        type === "digital"
          ? "امانت دیجیتال ثبت شد؛ می‌توانی کتاب را بخوانی."
          : "امانت ثبت شد.",
      );
      refresh();
    },
    onError,
  });
  const reserve = useMutation({
    mutationFn: () => createReservation(book._id),
    onSuccess: () => {
      toast.success("در صف رزرو قرار گرفتی.");
      refresh();
    },
    onError,
  });
  const cancel = useMutation({
    mutationFn: () => cancelReservation(reservation._id),
    onSuccess: () => {
      toast.success("رزرو لغو شد.");
      refresh();
    },
    onError,
  });

  const busy = borrow.isPending || reserve.isPending || cancel.isPending;

  if (loansQ.isPending || (physical && resQ.isPending)) {
    return <div className="h-40 animate-pulse rounded-2xl bg-paper-2" />;
  }

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-white p-5">
      <h2 className="font-bold text-ink">امانت و دسترسی</h2>

      {digital && (
        <Block icon={BookOpen} title="نسخه‌ی دیجیتال">
          {digitalLoan ? (
            <>
              <p className="text-sm text-muted">
                امانت دیجیتال فعال تا{" "}
                <b className="text-ink">{formatDate(digitalLoan.dueDate)}</b>
              </p>
              <Link
                to={`/read/${book._id}`}
                className={buttonStyles("primary")}
              >
                <BookOpen className="size-4" />
                خواندن کتاب
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">
                امانت دیجیتال ۱۴ روزه است و در این مدت می‌توانی کتاب را آنلاین
                بخوانی.
              </p>
              <Button
                disabled={busy}
                loading={borrow.isPending && borrow.variables === "digital"}
                onClick={() => borrow.mutate("digital")}
              >
                امانت دیجیتال
              </Button>
            </>
          )}
        </Block>
      )}

      {physical && (
        <Block icon={Library} title="نسخه‌ی چاپی">
          {physicalLoan ? (
            <>
              <p className="text-sm text-muted">
                {LOAN_STATUS[physicalLoan.status]} موعد:{" "}
                <b className="text-ink">{formatDate(physicalLoan.dueDate)}</b>
              </p>
              <Link to="/my-loans" className={buttonStyles("outline")}>
                مدیریت امانت‌ها
              </Link>
            </>
          ) : reservation?.status === "notified" ? (
            <>
              <p className="text-sm text-brand-700">
                نوبت توست! یک نسخه تا{" "}
                <b>{formatDateTime(reservation.expiresAt)}</b> برایت نگه داشته
                شده است.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={busy}
                  loading={borrow.isPending}
                  onClick={() => borrow.mutate("physical")}
                >
                  امانت چاپی
                </Button>
                <Button
                  variant="danger"
                  disabled={busy}
                  loading={cancel.isPending}
                  onClick={() => cancel.mutate()}
                >
                  لغو رزرو
                </Button>
              </div>
            </>
          ) : book.availableQuantity > 0 ? (
            <>
              <p className="text-sm text-muted">
                {fa(book.availableQuantity)} نسخه از {fa(book.quantity)} نسخه
                موجود است. مدت امانت ۱۴ روز است.
              </p>
              <Button
                disabled={busy}
                loading={borrow.isPending && borrow.variables === "physical"}
                onClick={() => borrow.mutate("physical")}
              >
                امانت چاپی
              </Button>
            </>
          ) : reservation ? (
            <>
              <p className="text-sm text-muted">
                در صف رزروی. جایگاه تو:{" "}
                <b className="text-ink">{fa(reservation.position)}</b>
              </p>
              <Button
                variant="danger"
                disabled={busy}
                loading={cancel.isPending}
                onClick={() => cancel.mutate()}
              >
                لغو رزرو
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted">
                همه‌ی نسخه‌ها امانت رفته‌اند.
                {queueLength > 0 &&
                  ` ${fa(queueLength)} نفر در صف انتظارند.`}{" "}
                با رزرو، به‌محض آزاد شدن یک نسخه ۴۸ ساعت برایت نگه داشته می‌شود.
              </p>
              <Button
                variant="outline"
                disabled={busy}
                loading={reserve.isPending}
                onClick={() => reserve.mutate()}
              >
                رزرو کتاب
              </Button>
            </>
          )}
        </Block>
      )}

      <p className="text-xs text-muted">
        هر کاربر حداکثر ۵ امانت فعال دارد و هر امانت یک‌بار برای ۷ روز تمدید
        می‌شود.
      </p>
    </section>
  );
}
