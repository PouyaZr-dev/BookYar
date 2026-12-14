import { useEffect, useState } from "react";
import { Search } from "lucide-react";

// برای ریست از بیرون، والد باید key این کامپوننت را عوض کند
export default function SearchInput({
  value,
  onSearch,
  placeholder,
  className = "",
}) {
  const [text, setText] = useState(value);

  //  وقتی مقدار value از بیرون تغییر کند، text را هم به‌روزرسانی کن
  useEffect(() => {
    if (text.trim() === value) return;
    const t = setTimeout(() => onSearch(text.trim()), 400);
    return () => clearTimeout(t);
  }, [text, value, onSearch]);

  return (
    <div className={`relative ${className}`}>
      <span className="pointer-events-none absolute inset-y-0 inset-s-0 flex items-center ps-3.5 text-muted">
        <Search className="size-4" />
      </span>
      <input
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-line bg-white py-2.5 ps-10 pe-3.5 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
      />
    </div>
  );
}
