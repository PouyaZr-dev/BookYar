import { ChevronLeft, ChevronRight } from "lucide-react";
import { fa } from "../../utils/format";

// شماره‌ها: اولی، آخری و صفحه‌ی جاری با همسایه‌هایش؛ بقیه با «…»
const buildItems = (page, pages) => {
  const nums = [...new Set([1, pages, page - 1, page, page + 1])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const items = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) items.push(`gap-${n}`);
    items.push(n);
  });
  return items;
};

const box =
  "flex size-9 items-center justify-center rounded-lg text-sm transition-colors";

export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;

  return (
    <nav
      aria-label="صفحه‌بندی"
      className="mt-10 flex items-center justify-center gap-1"
    >
      {/* در RTL «قبلی» به سمت راست است */}
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="صفحه‌ی قبل"
        className={`${box} border border-line bg-white text-muted hover:bg-paper-2 disabled:opacity-40`}
      >
        <ChevronRight className="size-4" />
      </button>

      {buildItems(page, pages).map((item) =>
        typeof item === "string" ? (
          <span key={item} className="px-1 text-muted">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            className={`${box} ${
              item === page
                ? "bg-brand-700 font-bold text-white"
                : "border border-line bg-white text-ink hover:bg-paper-2"
            }`}
          >
            {fa(item)}
          </button>
        ),
      )}

      <button
        type="button"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
        aria-label="صفحه‌ی بعد"
        className={`${box} border border-line bg-white text-muted hover:bg-paper-2 disabled:opacity-40`}
      >
        <ChevronLeft className="size-4" />
      </button>
    </nav>
  );
}
