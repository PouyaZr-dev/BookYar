import { FORMAT_LABELS } from "../../utils/books";

// تعریف استایل‌های مختلف بر اساس فرمت کتاب
const styles = {
  physical: "bg-paper-2 text-muted",
  digital: "bg-brand-50 text-brand-700",
  both: "bg-gold-300/25 text-gold-600",
};

// انتخاب استایل بر اساس فرمت کتاب
export default function FormatBadge({ format }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[format] ?? styles.physical}`}
    >
      {FORMAT_LABELS[format] ?? format}
    </span>
  );
}
