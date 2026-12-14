import { STATUS_LABELS } from "../../utils/loans";

const styles = {
  borrowed: "bg-brand-50 text-brand-700",
  return_requested: "bg-gold-300/25 text-gold-600",
  overdue: "bg-red-50 text-red-600",
  returned: "bg-paper-2 text-muted",
};

// یک کامپوننت برای نمایش وضعیت امانت با استفاده از یک نشان (Badge)
export default function LoanStatusBadge({ status }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[status] ?? styles.returned}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
