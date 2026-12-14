import { useState } from "react";
import { Link } from "react-router-dom";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import { BookOpen, Pencil, Plus, SearchX, Trash2 } from "lucide-react";
import { deleteBook, getBooks, getCategories } from "../../api/books";
import { imageUrl } from "../../api/axios";
import { useQueryParams } from "../../hooks/useQueryParams";
import { errorText } from "../../utils/errors";
import { hasPhysical } from "../../utils/books";
import { fa } from "../../utils/format";
import FormatBadge from "../../components/books/FormatBadge";
import Button from "../../components/ui/Button";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Pagination from "../../components/ui/Pagination";
import SearchInput from "../../components/ui/SearchInput";
import { buttonStyles } from "../../components/ui/button-styles";

const LIMIT = 10;

function MiniCover({ book }) {
  const src = imageUrl(book.coverImage);
  return (
    <span className="block aspect-2/3 w-10 shrink-0 overflow-hidden rounded-md bg-brand-50">
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <span className="flex size-full items-center justify-center text-brand-700">
          <BookOpen className="size-4" />
        </span>
      )}
    </span>
  );
}

export default function AdminBooksPage() {
  const qc = useQueryClient();
  const [params, setParams, setSearchParams] = useQueryParams();
  const [resetKey, setResetKey] = useState(0);
  const [target, setTarget] = useState(null);

  const keyword = params.get("keyword") ?? "";
  const category = params.get("category") ?? "";
  const page = Math.max(parseInt(params.get("page")) || 1, 1);
  const hasFilters = Boolean(keyword || category);

  const apiParams = { page, limit: LIMIT };
  if (keyword) apiParams.keyword = keyword;
  if (category) apiParams.category = category;

  const q = useQuery({
    queryKey: ["admin", "books", apiParams],
    queryFn: () => getBooks(apiParams),
    placeholderData: keepPreviousData,
  });
  const categoriesQ = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });
  const books = q.data?.books ?? [];

  const refresh = () => {
    for (const key of [
      "admin",
      "books",
      "book",
      "categories",
      "wishlist",
      "reading",
      "reservation",
    ]) {
      qc.invalidateQueries({ queryKey: [key] });
    }
  };

  const remove = useMutation({
    mutationFn: (book) => deleteBook(book._id),
    onSuccess: () => {
      toast.success("کتاب حذف شد.");
      setTarget(null);
      // اگر آخرین ردیف صفحه حذف شد، یک صفحه عقب برگرد
      if (books.length === 1 && page > 1) setParams({ page: page - 1 });
      refresh();
    },
    onError: (err) => {
      toast.error(errorText(err));
      setTarget(null);
    },
  });

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
    setResetKey((k) => k + 1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          key={resetKey}
          value={keyword}
          onSearch={(v) => setParams({ keyword: v })}
          placeholder="جست‌وجوی عنوان، نویسنده یا شابک"
          className="min-w-64 flex-1"
        />
        <select
          value={category}
          onChange={(e) => setParams({ category: e.target.value })}
          aria-label="دسته‌بندی"
          className="rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
        >
          <option value="">همه‌ی دسته‌ها</option>
          {(categoriesQ.data?.categories ?? []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <Link to="/admin/books/new" className={buttonStyles("primary")}>
          <Plus className="size-4" />
          افزودن کتاب
        </Link>
      </div>

      {q.data && <p className="text-sm text-muted">{fa(q.data.total)} کتاب</p>}

      {q.isPending ? (
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-white" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : books.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="کتابی پیدا نشد"
          text={
            hasFilters
              ? "با این فیلترها نتیجه‌ای نیست."
              : "هنوز کتابی ثبت نشده است. اولین کتاب را اضافه کن."
          }
          action={
            hasFilters || page > 1 ? (
              <Button variant="outline" onClick={clearFilters}>
                پاک‌کردن فیلترها
              </Button>
            ) : (
              <Link to="/admin/books/new" className={buttonStyles("primary")}>
                افزودن کتاب
              </Link>
            )
          }
        />
      ) : (
        <div
          className={`overflow-x-auto rounded-2xl border border-line bg-white transition-opacity ${
            q.isPlaceholderData ? "opacity-60" : ""
          }`}
        >
          <table className="w-full min-w-205 text-sm">
            <thead className="bg-paper text-xs text-muted">
              <tr>
                {["کتاب", "دسته", "قالب", "موجودی چاپی", "شابک", ""].map(
                  (h, i) => (
                    <th key={i} className="px-4 py-3 text-start font-medium">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {books.map((b) => (
                <tr key={b._id}>
                  <td className="max-w-72 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <MiniCover book={b} />
                      <div className="min-w-0">
                        <Link
                          to={`/books/${b._id}`}
                          className="line-clamp-1 font-medium text-ink hover:text-brand-700"
                        >
                          {b.title}
                        </Link>
                        <p className="truncate text-xs text-muted">
                          {b.author}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">{b.category}</td>
                  <td className="px-4 py-3">
                    <FormatBadge format={b.format} />
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink">
                    {hasPhysical(b)
                      ? `${fa(b.availableQuantity)} از ${fa(b.quantity)}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    <span dir="ltr" className="inline-block">
                      {b.isbn}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/admin/books/${b._id}/edit`}
                        aria-label={`ویرایش ${b.title}`}
                        className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-brand-50 hover:text-brand-700"
                      >
                        <Pencil className="size-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setTarget(b)}
                        aria-label={`حذف ${b.title}`}
                        className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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
        title="حذف کتاب"
        text={`کتاب «${target?.title ?? ""}» همراه با جلد، فایل PDF، پیشرفت مطالعه، رزروها و علاقه‌مندی‌های مرتبط برای همیشه حذف می‌شود. کتابی که امانت فعال دارد حذف نمی‌شود.`}
        confirmLabel="حذف کتاب"
        loading={remove.isPending}
        onConfirm={() => remove.mutate(target)}
        onCancel={() => setTarget(null)}
      />
    </div>
  );
}
