import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Clock } from "lucide-react";
import { borrowBook } from "../../api/loans";
import { cancelReservation, getMyReservations } from "../../api/reservations";
import { errorText } from "../../utils/errors";
import { MAX_RESERVATIONS } from "../../utils/loans";
import { fa } from "../../utils/format";
import ReservationCard from "../../components/reservations/ReservationCard";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/button-styles";

export default function ReservationsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [cancelTarget, setCancelTarget] = useState(null);

  const q = useQuery({
    queryKey: ["reservation", "list"],
    queryFn: getMyReservations,
  });

  // نوبت‌رسیده‌ها اول؛ بقیه به ترتیب سرور (جدیدترین اول)
  const items = [...(q.data?.reservations ?? [])].sort(
    (a, b) => (b.status === "notified") - (a.status === "notified"),
  );

  const refresh = () => {
    for (const key of ["reservation", "books", "book", "my-loans"]) {
      qc.invalidateQueries({ queryKey: [key] });
    }
  };

  const cancel = useMutation({
    mutationFn: (r) => cancelReservation(r._id),
    onSuccess: () => {
      toast.success("رزرو لغو شد.");
      setCancelTarget(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorText(err));
      setCancelTarget(null);
      refresh();
    },
  });

  const borrow = useMutation({
    mutationFn: (r) => borrowBook(r.book._id, "physical"),
    onSuccess: () => {
      toast.success("امانت ثبت شد.");
      refresh();
      navigate("/my-loans");
    },
    onError: (err) => {
      toast.error(errorText(err));
      refresh();
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-800">رزروهای من</h1>
        {q.data && (
          <p className="text-sm text-muted">
            رزرو فعال: {fa(items.length)} از {fa(MAX_RESERVATIONS)}
          </p>
        )}
      </div>

      {q.isPending ? (
        <div className="space-y-4">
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
          icon={Clock}
          title="رزرو فعالی نداری"
          text="اگر کتابی امانت رفته بود، از صفحه‌ی همان کتاب می‌توانی رزرویش کنی."
          action={
            <Link to="/books" className={buttonStyles("primary")}>
              مرور کتاب‌ها
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((r) => (
            <ReservationCard
              key={r._id}
              reservation={r}
              borrowing={borrow.isPending && borrow.variables?._id === r._id}
              cancelling={cancel.isPending && cancel.variables?._id === r._id}
              onBorrow={(res) => borrow.mutate(res)}
              onCancel={setCancelTarget}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="لغو رزرو"
        text={
          cancelTarget?.status === "notified"
            ? `نسخه‌ای که برای «${cancelTarget?.book?.title ?? ""}» نگه داشته شده به نفر بعدی در صف (یا موجودی کتابخانه) برمی‌گردد. مطمئنی؟`
            : `رزرو «${cancelTarget?.book?.title ?? ""}» لغو می‌شود و جایگاهت در صف را از دست می‌دهی. مطمئنی؟`
        }
        confirmLabel="لغو رزرو"
        loading={cancel.isPending}
        onConfirm={() => cancel.mutate(cancelTarget)}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}
