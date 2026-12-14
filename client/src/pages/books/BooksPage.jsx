import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { SearchX } from "lucide-react";
import { getBooks, getCategories } from "../../api/books";
// import { useWishlist } from "../../hooks/useWishlist";
// import { useWishlist } from "../../hooks/useWishList";
import { useWishlist } from "../../hooks/useWishlist";
import { fa } from "../../utils/format";
import BookCard from "../../components/books/BookCard";
import BookCardSkeleton from "../../components/books/BookCardSkeleton";
import BookFilters from "../../components/books/BookFilters";
import Pagination from "../../components/ui/Pagination";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Button from "../../components/ui/Button";

// صفحه‌ی کتاب‌ها که شامل فیلترها، لیست کتاب‌ها و صفحه‌بندی است

const LIMIT = 12;

export default function BooksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [resetKey, setResetKey] = useState(0);
  const wishlist = useWishlist();

  const keyword = searchParams.get("keyword") ?? "";
  const category = searchParams.get("category") ?? "";
  const format = searchParams.get("format") ?? "";
  const available = searchParams.get("available") === "true";
  const page = Math.max(parseInt(searchParams.get("page")) || 1, 1);
  const hasFilters = Boolean(keyword || category || format || available);

  // هر تغییر فیلتر، صفحه را به ۱ برمی‌گرداند (مگر خود page تغییر کند)
  const setParams = useCallback(
    (patch) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === "" || v == null || v === false) next.delete(k);
            else next.set(k, String(v));
          }
          if (!("page" in patch)) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
    setResetKey((k) => k + 1); // فیلد جست‌وجو را هم خالی می‌کند
  };

  const apiParams = { page, limit: LIMIT };
  if (keyword) apiParams.keyword = keyword;
  if (category) apiParams.category = category;
  if (format) apiParams.format = format;
  if (available) apiParams.available = "true";

  const booksQ = useQuery({
    queryKey: ["books", apiParams],
    queryFn: () => getBooks(apiParams),
    placeholderData: keepPreviousData,
  });
  const categoriesQ = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });

  const books = booksQ.data?.books ?? [];

  const goToPage = (p) => {
    setParams({ page: p });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-brand-800">کتاب‌ها</h1>
        {booksQ.data && (
          <p className="text-sm text-muted">{fa(booksQ.data.total)} کتاب</p>
        )}
      </div>

      <BookFilters
        key={resetKey}
        keyword={keyword}
        category={category}
        format={format}
        available={available}
        categories={categoriesQ.data?.categories ?? []}
        onChange={setParams}
      />

      {booksQ.isPending ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: LIMIT }, (_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : booksQ.isError ? (
        <ErrorState error={booksQ.error} onRetry={() => booksQ.refetch()} />
      ) : books.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="کتابی پیدا نشد"
          text={
            hasFilters
              ? "با این فیلترها نتیجه‌ای نیست. فیلترها را تغییر بده یا پاک کن."
              : "هنوز کتابی در کتابخانه ثبت نشده است."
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
          className={`grid grid-cols-2 gap-4 transition-opacity sm:grid-cols-3 lg:grid-cols-4 ${
            booksQ.isPlaceholderData ? "opacity-60" : ""
          }`}
        >
          {books.map((book) => (
            <BookCard
              key={book._id}
              book={book}
              wished={wishlist.has(book._id)}
              onToggleWish={() => wishlist.toggle(book._id)}
            />
          ))}
        </div>
      )}

      <Pagination
        page={booksQ.data?.page ?? page}
        pages={booksQ.data?.pages ?? 1}
        onChange={goToPage}
      />
    </div>
  );
}
