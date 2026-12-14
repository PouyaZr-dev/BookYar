import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import {
  ArrowRight,
  FileText,
  ImagePlus,
  Layers,
  Library,
  SearchX,
} from "lucide-react";
import {
  createBook,
  getBook,
  getCategories,
  updateBook,
} from "../../api/books";
import { errorText } from "../../utils/errors";
import { fa } from "../../utils/format";
import BookCover from "../../components/books/BookCover";
import AuthError from "../../components/auth/AuthError";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Field from "../../components/ui/Field";
import { buttonStyles } from "../../components/ui/button-styles";

const COVER_TYPES = ["image/jpeg", "image/png", "image/webp"];
const COVER_MAX = 2 * 1024 * 1024;
const PDF_MAX = 50 * 1024 * 1024;

const FORMATS = [
  { value: "physical", title: "چاپی", text: "فقط نسخه‌ی کاغذی", icon: Library },
  { value: "digital", title: "دیجیتال", text: "فقط فایل PDF", icon: FileText },
  { value: "both", title: "چاپی و دیجیتال", text: "هر دو نسخه", icon: Layers },
];

const sizeText = (bytes) =>
  `${fa(Math.round((bytes / 1024 / 1024) * 10) / 10)} مگابایت`;

const card = "rounded-2xl border border-line bg-white p-5";

function BookForm({ book, categories }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isEdit = Boolean(book);
  const borrowed = book ? book.quantity - book.availableQuantity : 0;
  // بک‌اند نام PDF را نمی‌فرستد؛ قالب دیجیتال یا هر دو یعنی PDF وجود دارد
  const hadPdf = Boolean(book && book.format !== "physical");

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm({
    defaultValues: {
      title: book?.title ?? "",
      author: book?.author ?? "",
      translator: book?.translator ?? "",
      publisher: book?.publisher ?? "",
      language: book?.language ?? "فارسی",
      isbn: book?.isbn ?? "",
      category: book?.category ?? "",
      pages: book?.pages ?? "",
      description: book?.description ?? "",
      format: book?.format ?? "physical",
      quantity: !book || book.format === "digital" ? 1 : book.quantity,
    },
  });
  const format = useWatch({ control, name: "format" });

  const [cover, setCover] = useState({ file: null, url: null });
  const [pdf, setPdf] = useState(null);
  const [coverError, setCoverError] = useState("");
  const [pdfError, setPdfError] = useState("");
  const [serverError, setServerError] = useState("");
  const urlRef = useRef(null);

  // آزاد کردن URL پیش‌نمایش هنگام خروج از صفحه
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const onCover = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!COVER_TYPES.includes(file.type)) {
      setCoverError("فرمت جلد باید jpg، png یا webp باشد");
      return;
    }
    if (file.size > COVER_MAX) {
      setCoverError("حجم جلد باید حداکثر ۲ مگابایت باشد");
      return;
    }
    setCoverError("");
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(file);
    urlRef.current = url;
    setCover({ file, url });
  };

  const onPdf = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type !== "application/pdf") {
      setPdfError("فایل انتخاب‌شده PDF نیست");
      return;
    }
    if (file.size > PDF_MAX) {
      setPdfError("حجم فایل باید حداکثر ۵۰ مگابایت باشد");
      return;
    }
    setPdfError("");
    setPdf(file);
  };

  const save = useMutation({
    mutationFn: (fd) => (isEdit ? updateBook(book._id, fd) : createBook(fd)),
    onSuccess: () => {
      toast.success(isEdit ? "تغییرات ذخیره شد." : "کتاب اضافه شد.");
      for (const key of [
        "admin",
        "books",
        "book",
        "categories",
        "wishlist",
        "reading",
        "my-loans",
        "reservation",
      ]) {
        qc.invalidateQueries({ queryKey: [key] });
      }
      navigate("/admin/books");
    },
    onError: (err) => {
      setServerError(errorText(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  });

  const onSubmit = (v) => {
    if (v.format !== "physical" && !hadPdf && !pdf) {
      setPdfError("برای کتاب دیجیتال، فایل PDF الزامی است");
      return;
    }
    setServerError("");

    const fd = new FormData();
    fd.append("title", v.title.trim());
    fd.append("author", v.author.trim());
    fd.append("translator", v.translator.trim());
    fd.append("publisher", v.publisher.trim());
    fd.append("language", v.language.trim() || "فارسی");
    fd.append("isbn", v.isbn.trim());
    fd.append("category", v.category.trim());
    fd.append("description", v.description.trim());
    if (String(v.pages).trim()) fd.append("pages", String(v.pages).trim());
    fd.append("format", v.format);
    if (v.format !== "digital")
      fd.append("quantity", String(Number(v.quantity)));
    if (cover.file) fd.append("coverImage", cover.file);
    if (v.format !== "physical" && pdf) fd.append("pdfFile", pdf);
    save.mutate(fd);
  };

  // هشدارهای قبل از ذخیره (بک‌اند هم همین قوانین را اعمال می‌کند)
  let formatWarning = "";
  if (isEdit && book.format !== "physical" && format === "physical") {
    formatWarning =
      "با تغییر به «چاپی»، فایل PDF حذف می‌شود. تا وقتی امانت دیجیتال فعال وجود دارد این تغییر انجام نمی‌شود.";
  } else if (isEdit && borrowed > 0 && format === "digital") {
    formatWarning = `تا وقتی ${fa(borrowed)} نسخه‌ی چاپی در امانت است، نمی‌توان کتاب را فقط دیجیتال کرد.`;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-brand-800">
          {isEdit ? "ویرایش کتاب" : "افزودن کتاب"}
        </h2>
        <Link to="/admin/books" className={buttonStyles("ghost", "sm")}>
          <ArrowRight className="size-4" />
          بازگشت به فهرست
        </Link>
      </div>

      <AuthError message={serverError} />

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="grid gap-6 lg:grid-cols-[260px_1fr]"
      >
        <aside className="space-y-4">
          <div className={card}>
            <h3 className="mb-3 text-sm font-bold text-ink">جلد کتاب</h3>
            <div className="mx-auto aspect-[2/3] w-full max-w-[200px] overflow-hidden rounded-xl border border-line bg-paper-2">
              {cover.url ? (
                <img
                  src={cover.url}
                  alt="پیش‌نمایش جلد"
                  className="size-full object-cover"
                />
              ) : book ? (
                <BookCover book={book} className="size-full" />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 text-muted">
                  <ImagePlus className="size-8" />
                  <span className="text-xs">بدون جلد</span>
                </div>
              )}
            </div>
            <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line px-3 py-2.5 text-sm text-muted transition-colors hover:bg-paper">
              <ImagePlus className="size-4 text-brand-700" />
              {cover.file ? "تغییر تصویر" : "انتخاب تصویر"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={onCover}
              />
            </label>
            <p className="mt-2 text-xs text-muted">
              jpg، png یا webp، حداکثر ۲ مگابایت.
              {!cover.file && book && " بدون انتخاب فایل، جلد فعلی حفظ می‌شود."}
            </p>
            {coverError && (
              <p className="mt-1 text-xs text-red-600">{coverError}</p>
            )}
          </div>

          {format !== "physical" && (
            <div className={card}>
              <h3 className="mb-1 text-sm font-bold text-ink">فایل PDF کتاب</h3>
              <p className="mb-3 text-xs text-muted">
                {hadPdf
                  ? "فایل فعلی ثبت شده است؛ برای جایگزینی، فایل جدید انتخاب کن."
                  : "انتخاب فایل الزامی است (حداکثر ۵۰ مگابایت)."}
              </p>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-line px-3 py-3 text-sm text-muted transition-colors hover:bg-paper">
                <FileText className="size-5 shrink-0 text-brand-700" />
                <span className="truncate">
                  {pdf ? pdf.name : "انتخاب فایل PDF"}
                </span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="sr-only"
                  onChange={onPdf}
                />
              </label>
              {pdf && (
                <p className="mt-1 text-xs text-muted">{sizeText(pdf.size)}</p>
              )}
              {pdfError && (
                <p className="mt-1 text-xs text-red-600">{pdfError}</p>
              )}
            </div>
          )}
        </aside>

        <div className="space-y-6">
          <section className={`${card} grid gap-4 sm:grid-cols-2`}>
            <h3 className="text-sm font-bold text-ink sm:col-span-2">مشخصات</h3>
            <Field
              label="عنوان"
              required
              className="sm:col-span-2"
              error={errors.title?.message}
              {...register("title", { required: "عنوان را وارد کن" })}
            />
            <Field
              label="نویسنده"
              required
              error={errors.author?.message}
              {...register("author", { required: "نام نویسنده را وارد کن" })}
            />
            <Field label="مترجم" {...register("translator")} />
            <Field label="ناشر" {...register("publisher")} />
            <Field label="زبان" {...register("language")} />
            <Field
              label="شابک (ISBN)"
              required
              dir="ltr"
              error={errors.isbn?.message}
              {...register("isbn", { required: "شابک را وارد کن" })}
            />
            <div>
              <Field
                label="دسته‌بندی"
                required
                list="book-categories"
                autoComplete="off"
                error={errors.category?.message}
                {...register("category", {
                  required: "دسته‌بندی را وارد کن",
                })}
              />
              <datalist id="book-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <Field
              label="تعداد صفحه"
              type="number"
              min={1}
              error={errors.pages?.message}
              {...register("pages", {
                validate: (v) =>
                  String(v).trim() === "" ||
                  (Number.isInteger(Number(v)) && Number(v) >= 1) ||
                  "تعداد صفحه باید عدد صحیح مثبت باشد",
              })}
            />
            <Field
              as="textarea"
              rows={5}
              label="توضیحات"
              className="sm:col-span-2"
              {...register("description")}
            />
          </section>

          <section className={`${card} space-y-4`}>
            <h3 className="text-sm font-bold text-ink">قالب و موجودی</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {FORMATS.map(({ value, title, text, icon: Icon }) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 transition-colors hover:bg-paper focus-within:ring-2 focus-within:ring-brand-600/30 has-checked:border-brand-600 has-checked:bg-brand-50"
                >
                  <input
                    type="radio"
                    value={value}
                    className="sr-only"
                    {...register("format")}
                  />
                  <Icon className="mt-0.5 size-5 shrink-0 text-brand-700" />
                  <span>
                    <span className="block text-sm font-medium text-ink">
                      {title}
                    </span>
                    <span className="block text-xs text-muted">{text}</span>
                  </span>
                </label>
              ))}
            </div>

            {formatWarning && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">
                {formatWarning}
              </p>
            )}

            {format !== "digital" && (
              <Field
                label="تعداد کل نسخه‌های چاپی"
                type="number"
                min={borrowed}
                required
                className="sm:max-w-xs"
                error={errors.quantity?.message}
                hint={
                  borrowed > 0
                    ? `${fa(borrowed)} نسخه در امانت است؛ تعداد کل نباید کمتر از آن باشد.`
                    : undefined
                }
                {...register("quantity", {
                  validate: (v) =>
                    format === "digital" ||
                    (Number.isInteger(Number(v)) &&
                      String(v).trim() !== "" &&
                      Number(v) >= borrowed) ||
                    (borrowed > 0
                      ? `تعداد باید عدد صحیح و حداقل ${fa(borrowed)} باشد`
                      : "تعداد باید عدد صحیح و غیرمنفی باشد"),
                })}
              />
            )}
          </section>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" loading={save.isPending}>
              {isEdit ? "ذخیره‌ی تغییرات" : "افزودن کتاب"}
            </Button>
            <Link to="/admin/books" className={buttonStyles("outline")}>
              انصراف
            </Link>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function AdminBookFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);

  const bookQ = useQuery({
    queryKey: ["book", id],
    queryFn: () => getBook(id),
    enabled: isEdit,
    staleTime: 0,
    refetchOnMount: "always",
    retry: (count, err) =>
      !err.response?.status || err.response.status >= 500 ? count < 1 : false,
  });
  const catsQ = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    staleTime: 5 * 60_000,
  });

  if (isEdit && bookQ.isPending) {
    return (
      <div className="h-96 animate-pulse rounded-2xl border border-line bg-white" />
    );
  }
  if (isEdit && bookQ.isError) {
    const status = bookQ.error.response?.status;
    return status === 400 || status === 404 ? (
      <EmptyState
        icon={SearchX}
        title="کتاب پیدا نشد"
        action={
          <Link to="/admin/books" className={buttonStyles("outline")}>
            بازگشت به فهرست
          </Link>
        }
      />
    ) : (
      <ErrorState error={bookQ.error} onRetry={() => bookQ.refetch()} />
    );
  }

  return (
    <BookForm
      key={id ?? "new"}
      book={isEdit ? bookQ.data.book : undefined}
      categories={catsQ.data?.categories ?? []}
    />
  );
}
