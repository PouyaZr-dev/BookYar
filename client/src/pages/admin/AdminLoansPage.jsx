import { useState } from "react";
import { Link } from "react-router-dom";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import { SearchX } from "lucide-react";
import { approveReturn, getAllLoans } from "../../api/loans";
import { useQueryParams } from "../../hooks/useQueryParams";
import { usePendingReturns } from "../../hooks/usePendingReturns";
import { errorText } from "../../utils/errors";
import { fa, formatDate } from "../../utils/format";
import FormatBadge from "../../components/books/FormatBadge";
import LoanStatusBadge from "../../components/loans/loanStatusBadge";
import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Pagination from "../../components/ui/Pagination";
import SearchInput from "../../components/ui/SearchInput";

const LIMIT = 10;
const STATUSES = ["return_requested", "borrowed", "overdue", "returned"];
const TABS = [
  { key: "", label: "همه" },
  { key: "return_requested", label: "منتظر تأیید" },
  { key: "borrowed", label: "در امانت" },
  { key: "overdue", label: "سررسید گذشته" },
  { key: "returned", label: "برگردانده‌شده" },
];

const HEAD = [
  "کتاب",
  "کاربر",
  "نوع",
  "وضعیت",
  "تاریخ امانت",
  "موعد / بازگشت",
  "",
];

export default function AdminLoansPage() {
  const qc = useQueryClient();
  const [params, setParams, setSearchParams] = useQueryParams();
  const [resetKey, setResetKey] = useState(0);
  const [target, setTarget] = useState(null);
  const pending = usePendingReturns();

  const rawStatus = params.get("status") ?? "";
  const status = STATUSES.includes(rawStatus) ? rawStatus : "";
  const rawType = params.get("type") ?? "";
  const type = ["physical", "digital"].includes(rawType) ? rawType : "";
  const search = params.get("search") ?? "";
  const page = Math.max(parseInt(params.get("page")) || 1, 1);
  const hasFilters = Boolean(status || type || search);

  const apiParams = { page, limit: LIMIT };
  if (status) apiParams.status = status;
  if (type) apiParams.type = type;
  if (search) apiParams.search = search;

  const q = useQuery({
    queryKey: ["admin", "loans", apiParams],
    queryFn: () => getAllLoans(apiParams),
    placeholderData: keepPreviousData,
  });
  const loans = q.data?.loans ?? [];

  const refresh = () => {
    for (const key of [
      "admin",
      "books",
      "book",
      "reservation",
      "my-loans",
      "reading",
    ]) {
      qc.invalidateQueries({ queryKey: [key] });
    }
  };

  const approve = useMutation({
    mutationFn: (loan) => approveReturn(loan._id),
    onSuccess: () => {
      toast.success("بازگشت کتاب ثبت شد.");
      setTarget(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorText(err));
      setTarget(null);
      refresh();
    },
  });

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
    setResetKey((k) => k + 1);
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setParams({ status: t.key })}
            className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm transition-colors ${
              status === t.key
                ? "bg-brand-50 font-medium text-brand-700 ring-1 ring-brand-300"
                : "text-muted hover:bg-paper-2"
            }`}
          >
            {t.label}
            {t.key === "return_requested" && pending > 0 && (
              <span className="flex min-w-5 items-center justify-center rounded-full bg-gold-500 px-1.5 text-[11px] font-bold text-white">
                {fa(pending)}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <SearchInput
          key={resetKey}
          value={search}
          onSearch={(v) => setParams({ search: v })}
          placeholder="جست‌وجوی کاربر، ایمیل، عنوان یا نویسنده"
          className="min-w-64 flex-1"
        />
        <select
          value={type}
          onChange={(e) => setParams({ type: e.target.value })}
          aria-label="نوع امانت"
          className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        >
          <option value="">همه‌ی انواع</option>
          <option value="physical">چاپی</option>
          <option value="digital">دیجیتال</option>
        </select>
        {q.data && (
          <p className="self-center text-sm text-muted">
            {fa(q.data.total)} امانت
          </p>
        )}
      </div>

      {q.isPending ? (
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-white" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : loans.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="امانتی پیدا نشد"
          text={
            hasFilters
              ? "با این فیلترها نتیجه‌ای نیست."
              : "هنوز امانتی ثبت نشده است."
          }
          action={
            (hasFilters || page > 1) && (
              <Button variant="outline" onClick={clearFilters}>
                پاک‌کردن فیلترها
              </Button>
            )
          }
        />
      ) : (
        <div
          className={`overflow-x-auto rounded-2xl border border-line bg-white transition-opacity ${
            q.isPlaceholderData ? "opacity-60" : ""
          }`}
        >
          <table className="w-full min-w-215 text-sm">
            <thead className="bg-paper text-xs text-muted">
              <tr>
                {HEAD.map((h, i) => (
                  <th key={i} className="px-4 py-3 text-start font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loans.map((loan) => {
                const requested = loan.status === "return_requested";
                const active = loan.status !== "returned";
                return (
                  <tr
                    key={loan._id}
                    className={requested ? "bg-gold-300/10" : undefined}
                  >
                    <td className="max-w-56 px-4 py-3">
                      {loan.book ? (
                        <Link
                          to={`/books/${loan.book._id}`}
                          className="line-clamp-1 font-medium text-ink hover:text-brand-700"
                        >
                          {loan.book.title}
                        </Link>
                      ) : (
                        <span className="text-muted">کتاب حذف‌شده</span>
                      )}
                      {loan.book?.author && (
                        <p className="truncate text-xs text-muted">
                          {loan.book.author}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {loan.user ? (
                        <>
                          <p className="text-ink">{loan.user.name}</p>
                          <span
                            dir="ltr"
                            className="inline-block text-xs text-muted"
                          >
                            {loan.user.email}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted">کاربر حذف‌شده</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <FormatBadge format={loan.type} />
                    </td>
                    <td className="px-4 py-3">
                      <LoanStatusBadge status={loan.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink">
                      {formatDate(loan.issueDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <p className="text-ink">
                        {formatDate(active ? loan.dueDate : loan.returnDate)}
                      </p>
                      <p className="text-xs text-muted">
                        {active ? "موعد بازگشت" : "تاریخ بازگشت"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-end">
                      {active && (
                        <Button
                          size="sm"
                          variant={requested ? "primary" : "outline"}
                          disabled={approve.isPending}
                          onClick={() => setTarget(loan)}
                        >
                          {requested ? "تأیید بازگشت" : "ثبت بازگشت"}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        page={q.data?.page ?? page}
        pages={q.data?.pages ?? 1}
        onChange={(p) => {
          setParams({ page: p });
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
      />

      <ConfirmDialog
        open={Boolean(target)}
        title="ثبت بازگشت کتاب"
        text={
          target?.type === "digital"
            ? `امانت دیجیتال «${target?.book?.title ?? "—"}» برای «${target?.user?.name ?? "—"}» بسته می‌شود.`
            : `بازگشت «${target?.book?.title ?? "—"}» از «${target?.user?.name ?? "—"}» ثبت می‌شود. نسخه آزاد می‌شود و اگر کسی در صف رزرو باشد، ۴۸ ساعت برایش نگه داشته می‌شود.`
        }
        confirmLabel="ثبت بازگشت"
        loading={approve.isPending}
        onConfirm={() => approve.mutate(target)}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
