import { useEffect, useState } from "react";
import { Search } from "lucide-react";

const field =
  "w-full rounded-xl border border-line bg-white py-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20";

export default function BookFilters({
  keyword,
  category,
  format,
  available,
  categories,
  onChange,
}) {
  const [text, setText] = useState(keyword);

  // جست‌وجو با تأخیر ۴۰۰ میلی‌ثانیه، تا با هر کاراکتر درخواست نرود
  useEffect(() => {
    if (text.trim() === keyword) return;
    const t = setTimeout(() => onChange({ keyword: text.trim() }), 400);
    return () => clearTimeout(t);
  }, [text, keyword, onChange]);

  return (
    <div className="grid gap-3 rounded-2xl border border-line bg-white p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5 text-muted">
          <Search className="size-4" />
        </span>
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="جست‌وجوی عنوان، نویسنده یا شابک"
          className={`${field} ps-10 pe-3.5`}
        />
      </div>

      <select
        value={category}
        onChange={(e) => onChange({ category: e.target.value })}
        className={`${field} px-3`}
        aria-label="دسته‌بندی"
      >
        <option value="">همه‌ی دسته‌ها</option>
        {categories.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>

      <select
        value={format}
        onChange={(e) => onChange({ format: e.target.value })}
        className={`${field} px-3`}
        aria-label="قالب کتاب"
      >
        <option value="">همه‌ی قالب‌ها</option>
        <option value="physical">دارای نسخه‌ی چاپی</option>
        <option value="digital">دارای نسخه‌ی دیجیتال</option>
      </select>

      <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={available}
          onChange={(e) => onChange({ available: e.target.checked })}
          className="size-4 rounded border-line accent-brand-700"
        />
        فقط کتاب‌های موجود
      </label>
    </div>
  );
}
