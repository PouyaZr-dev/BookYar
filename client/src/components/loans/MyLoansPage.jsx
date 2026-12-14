import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { AlertTriangle, BookMarked, History } from "lucide-react";
import { getMyLoans, renewLoan, requestReturn } from "../../api/loans";
import { errorText } from "../../utils/errors";
import { ACTIVE_STATUSES, MAX_ACTIVE_LOANS } from "../../utils/loans";
import { fa } from "../../utils/format";
import LoanCard from "../../components/loans/LoanCard";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/button-styles";

// یک صفحه برای نمایش امانت‌های کاربر با قابلیت مشاهده امانت‌های فعال و تاریخچه
function LoanSkeleton() {
  return (
    <div className="flex animate-pulse gap-4 rounded-2xl border border-line bg-white p-4">
      <div className="aspect-2/3 w-24 rounded-xl bg-paper-2" />
      <div className="flex-1 space-y-3">
        <div className="h-4 w-1/2 rounded bg-paper-2" />
        <div className="h-3 w-1/3 rounded bg-paper-2" />
        <div className="h-3 w-2/3 rounded bg-paper-2" />
      </div>
    </div>
  );
}

// صفحه اصلی برای نمایش امانت‌های کاربر با قابلیت مشاهده امانت‌های فعال و تاریخچه
export default function MyLoansPage() {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "history" ? "history" : "active";
  const [returnTarget, setReturnTarget] = useState(null);

  const activeQ = useQuery({
    queryKey: ["my-loans", "active"],
    queryFn: () => getMyLoans({ status: ACTIVE_STATUSES }),
  });
  const historyQ = useQuery({
    queryKey: ["my-loans", "history"],
    queryFn: () => getMyLoans({ status: "returned" }),
    enabled: tab === "history",
  });
  const query = tab === "active" ? activeQ : historyQ;
  const loans = query.data?.loans ?? [];

  const activeLoans = activeQ.data?.loans ?? [];
  const overdueCount = activeLoans.filter((l) => l.status === "overdue").length;

  const refresh = () => qc.invalidateQueries({ queryKey: ["my-loans"] });

  const renew = useMutation({
    mutationFn: (loan) => renewLoan(loan._id),
    onSuccess: () => {
      toast.success("امانت ۷ روز تمدید شد.");
      refresh();
    },
    onError: (err) => {
      toast.error(errorText(err));
      refresh();
    },
  });

  const returnReq = useMutation({
    mutationFn: (loan) => requestReturn(loan._id),
    onSuccess: () => {
      toast.success("درخواست بازگشت ثبت شد؛ کتاب را به کتابخانه تحویل بده.");
      setReturnTarget(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorText(err));
      setReturnTarget(null);
      refresh();
    },
  });

  const setTab = (next) =>
    setSearchParams(next === "history" ? { tab: "history" } : {}, {
      replace: true,
    });

  const tabClass = (name) =>
    `flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
      tab === name
        ? "bg-brand-700 text-white"
        : "bg-white text-muted border border-line hover:bg-paper-2"
    }`;

  // یک صفحه برای نمایش امانت‌های کاربر با قابلیت مشاهده امانت‌های فعال و تاریخچه
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-brand-800">امانت‌های من</h1>
        {activeQ.data && (
          <p className="text-sm text-muted">
            امانت فعال: {fa(activeLoans.length)} از {fa(MAX_ACTIVE_LOANS)}
          </p>
        )}
      </div>
      {/* // نمایش هشدار در صورت وجود امانت‌های سررسیدشده */}
      {overdueCount > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-500" />
          <span>
            {fa(overdueCount)} امانت سررسیدشده داری. لطفاً هرچه زودتر کتاب را به
            کتابخانه برگردان.
          </span>
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("active")}
          className={tabClass("active")}
        >
          <BookMarked className="size-4" />
          فعال
          {activeQ.data && (
            <span className="opacity-80">({fa(activeLoans.length)})</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={tabClass("history")}
        >
          <History className="size-4" />
          تاریخچه
        </button>
      </div>
      {query.isPending ? (
        <div className="space-y-4">
          <LoanSkeleton />
          <LoanSkeleton />
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : loans.length === 0 ? (
        <EmptyState
          icon={tab === "active" ? BookMarked : History}
          title={
            tab === "active" ? "امانت فعالی نداری" : "تاریخچه‌ای وجود ندارد"
          }
          text={
            tab === "active"
              ? "از فهرست کتاب‌ها یک کتاب انتخاب کن و امانت بگیر."
              : "کتاب‌هایی که برگردانده‌ای اینجا نمایش داده می‌شوند."
          }
          action={
            tab === "active" && (
              <Link to="/books" className={buttonStyles("primary")}>
                مرور کتاب‌ها
              </Link>
            )
          }
        />
      ) : (
        // نمایش لیست امانت‌ها با قابلیت تمدید و درخواست بازگشت
        <div className="space-y-4">
          {loans.map((loan) => (
            <LoanCard
              key={loan._id}
              loan={loan}
              renewing={renew.isPending && renew.variables?._id === loan._id}
              returning={
                returnReq.isPending && returnReq.variables?._id === loan._id
              }
              onRenew={(l) => renew.mutate(l)}
              onRequestReturn={setReturnTarget}
            />
          ))}
        </div>
      )}
      {/* // نمایش دیالوگ تأیید برای درخواست بازگشت کتاب */}
      <ConfirmDialog
        open={Boolean(returnTarget)}
        title="درخواست بازگشت کتاب"
        text={`با ثبت این درخواست، کتاب «${returnTarget?.book?.title ?? ""}» در انتظار تحویل به کتابخانه قرار می‌گیرد و کتابدار بعد از دریافت، بازگشت را تأیید می‌کند. این درخواست قابل لغو نیست.`}
        confirmLabel="ثبت درخواست"
        loading={returnReq.isPending}
        onConfirm={() => returnReq.mutate(returnTarget)}
        onCancel={() => setReturnTarget(null)}
      />
    </div>
  );
}
