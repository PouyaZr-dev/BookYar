import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, BookMarked, Inbox, Library, Users } from "lucide-react";
import { getDashboardStats } from "../../api/stats";
import { usePendingReturns } from "../../hooks/usePendingReturns";
import { buildMonthSeries } from "../../utils/stats";
import { fa } from "../../utils/format";
import StatCard from "../../components/admin/StatCard";
import ErrorState from "../../components/ui/ErrorState";

const COLORS = [
  "#1f5f4a",
  "#c99a2e",
  "#4e967a",
  "#a87e21",
  "#80b89f",
  "#e6c875",
  "#184a3a",
  "#aed5c0",
];

const tooltipStyle = {
  direction: "rtl",
  fontFamily: "inherit",
  fontSize: 13,
  borderRadius: 12,
  border: "1px solid #e3ddce",
};
const tick = { fontSize: 12, fill: "#5c6b65" };

function ChartCard({ title, subtitle, className = "", children }) {
  return (
    <section
      className={`rounded-2xl border border-line bg-white p-5 ${className}`}
    >
      <h2 className="font-bold text-ink">{title}</h2>
      {subtitle && <p className="mb-4 text-xs text-muted">{subtitle}</p>}
      {children}
    </section>
  );
}

function NoData() {
  return (
    <p className="py-16 text-center text-sm text-muted">
      هنوز داده‌ای برای نمایش وجود ندارد.
    </p>
  );
}

export default function DashboardPage() {
  const pending = usePendingReturns();
  const q = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: getDashboardStats,
  });

  if (q.isPending) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-line bg-white"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-white" />
      </div>
    );
  }
  if (q.isError) {
    return <ErrorState error={q.error} onRetry={() => q.refetch()} />;
  }

  const s = q.data.stats;
  const months = buildMonthSeries(s.loansPerMonth);
  const hasMonthly = months.some((m) => m.count > 0);
  const maxTop = Math.max(...s.topBooks.map((b) => b.count), 1);

  return (
    <div className="space-y-6">
      {pending > 0 && (
        <Link
          to="/admin/loans?status=return_requested"
          className="flex items-center gap-3 rounded-xl border border-gold-400 bg-gold-300/15 p-4 text-sm text-ink hover:bg-gold-300/25"
        >
          <Inbox className="size-5 text-gold-600" />
          <span>
            <b>{fa(pending)}</b> درخواست بازگشت منتظر تأیید توست. برای بررسی
            کلیک کن.
          </span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Library} label="عنوان کتاب" value={s.totalTitles} />
        <StatCard icon={Users} label="کاربر" value={s.totalUsers} tone="gold" />
        <StatCard icon={BookMarked} label="امانت فعال" value={s.activeLoans} />
        <StatCard
          icon={AlertTriangle}
          label="امانت سررسیدشده"
          value={s.overdueLoans}
          tone="red"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="امانت‌ها در ۶ ماه اخیر"
          subtitle="ماه‌ها میلادی‌اند (آمار سرور بر اساس ماه میلادی گروه‌بندی می‌شود)"
        >
          {hasMonthly ? (
            <div dir="ltr" className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={months}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e3ddce"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={tick}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={tick}
                    tickFormatter={(v) => fa(v)}
                  />
                  <Tooltip
                    cursor={{ fill: "#f3eee2" }}
                    formatter={(v) => [fa(v), "امانت"]}
                    contentStyle={tooltipStyle}
                  />
                  <Bar
                    dataKey="count"
                    fill="#1f5f4a"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <NoData />
          )}
        </ChartCard>

        <ChartCard
          title="کتاب‌ها به تفکیک دسته"
          subtitle="تعداد عنوان در هر دسته"
        >
          {s.booksByCategory.length ? (
            <div className="grid items-center gap-4 sm:grid-cols-2">
              <div dir="ltr" className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={s.booksByCategory}
                      dataKey="count"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {s.booksByCategory.map((c, i) => (
                        <Cell
                          key={c.category}
                          fill={COLORS[i % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v, name) => [fa(v), name]}
                      contentStyle={tooltipStyle}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-sm">
                {s.booksByCategory.map((c, i) => (
                  <li key={c.category} className="flex items-center gap-2">
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="flex-1 truncate text-ink">
                      {c.category}
                    </span>
                    <span className="text-muted">{fa(c.count)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <NoData />
          )}
        </ChartCard>
      </div>

      <ChartCard
        title="پرامانت‌ترین کتاب‌ها"
        subtitle="۵ کتاب برتر از ابتدا تا امروز"
      >
        {s.topBooks.length ? (
          <ol className="space-y-4">
            {s.topBooks.map((b, i) => (
              <li key={`${b.title}-${i}`} className="flex items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                  {fa(i + 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-medium text-ink">{b.title}</p>
                    <span className="shrink-0 text-sm text-muted">
                      {fa(b.count)} امانت
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted">{b.author}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-2">
                    <div
                      className="h-full rounded-full bg-brand-600"
                      style={{ width: `${(b.count / maxTop) * 100}%` }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <NoData />
        )}
      </ChartCard>
    </div>
  );
}
