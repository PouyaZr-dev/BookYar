import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileX,
  Loader2,
  Lock,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { getBook } from "../../api/books";
import { getProgress, saveProgress } from "../../api/reading";
import { usePdfDocument } from "../../hooks/usePdfDocument";
import { fa } from "../../utils/format";
import PdfPage from "../../components/reader/PdfPage";
import FullPageSpinner from "../auth/ui/FullPageSpinner";
import ErrorState from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/button-styles";

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;
const SAVE_DELAY = 1200;

const toLatinDigits = (s) =>
  s.replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));

// توضیح خطاهای بارگذاری PDF و ارائه‌ی پیام مناسب به کاربر
function describe(error) {
  const status = error?.status;
  //   اگر خطای دسترسی (401 یا 403) رخ داد، پیام مناسب را نمایش می‌دهد
  if (status === 401 || status === 403) {
    return {
      icon: Lock,
      title: "به این کتاب دسترسی نداری",
      text: "برای خواندن کتاب باید امانت دیجیتال فعال داشته باشی.",
    };
  }
  // اگر کتاب پیدا نشد یا خطای دیگری رخ داد، پیام مناسب را نمایش می‌دهد
  if (status === 404) {
    return {
      icon: FileX,
      title: "نسخه‌ی دیجیتال پیدا نشد",
      text: "این کتاب نسخه‌ی دیجیتال ندارد.",
    };
  }
  //   اگر خطای دیگری رخ داد، پیام مناسب را نمایش می‌دهد
  return {
    icon: FileX,
    title: "بارگذاری کتاب ناموفق بود",
    text: "اتصال اینترنت و سرور را بررسی کن و دوباره تلاش کن.",
  };
}

// یک کامپوننت برای نمایش پیام خطا یا اطلاعیه به کاربر با آیکون و متن مناسب
function Notice({ bookId, icon: Icon, title, text }) {
  return (
    <div dir="rtl" className="mx-auto mt-16 max-w-sm text-center">
      <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Icon className="size-7" />
      </span>
      <h2 className="text-lg font-bold text-brand-800">{title}</h2>
      <p className="mt-1 text-sm text-muted">{text}</p>
      <Link
        to={`/books/${bookId}`}
        className={`${buttonStyles("outline")} mt-5`}
      >
        رفتن به صفحه‌ی کتاب
      </Link>
    </div>
  );
}

// ورودی شماره‌ی صفحه؛ با تغییر صفحه با key دوباره ساخته می‌شود
function PageInput({ page, numPages, onGo }) {
  const submit = (e) => {
    const v = parseInt(toLatinDigits(e.target.value), 10);
    if (Number.isFinite(v)) onGo(v);
    else e.target.value = String(page);
  };
  //   استفاده از onBlur و onKeyDown برای ارسال شماره‌ی صفحه هنگام خروج از ورودی یا فشار دادن Enter
  return (
    <input
      key={page}
      defaultValue={page}
      inputMode="numeric"
      aria-label="شماره‌ی صفحه"
      onBlur={submit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="w-14 rounded-lg border border-line bg-white py-1 text-center text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
      data-max={numPages}
    />
  );
}

// کامپوننت اصلی خواننده‌ی PDF که کتاب را نمایش می‌دهد و قابلیت تغییر صفحه و بزرگ‌نمایی را فراهم می‌کند
function Reader({ bookId, title, initialPage }) {
  const qc = useQueryClient();
  const { doc, error, loading } = usePdfDocument(bookId);
  const [page, setPage] = useState(initialPage);
  const [zoom, setZoom] = useState(1);
  const [renderError, setRenderError] = useState(null);
  const [width, setWidth] = useState(0);

  const mainRef = useRef(null);
  const pendingRef = useRef(null);
  const timerRef = useRef(null);

  const numPages = doc?.numPages ?? 0;
  const pageNo = numPages ? Math.min(Math.max(page, 1), numPages) : page;

  // عرض ناحیه‌ی مطالعه برای تنظیم خودکار اندازه‌ی صفحه
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ذخیره‌ی پیشرفت (خطاها بی‌صدا نادیده گرفته می‌شوند)
  const flush = useCallback(() => {
    clearTimeout(timerRef.current);
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;
    saveProgress(bookId, pending)
      .then(() => qc.invalidateQueries({ queryKey: ["reading", "list"] }))
      .then(() => qc.invalidateQueries({ queryKey: ["my-loans"] }))
      .catch(() => {});
  }, [bookId, qc]);

  // ذخیره هنگام مخفی شدن تب، بستن صفحه و خروج از خواننده
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  //   رفتن به صفحه‌ی مشخص‌شده و ذخیره‌ی پیشرفت بعد از تأخیر
  const goTo = useCallback(
    (target) => {
      if (!numPages) return;
      const n = Math.min(Math.max(Math.round(target), 1), numPages);
      setPage(n);
      mainRef.current?.scrollTo({ top: 0 });
      pendingRef.current = { lastPage: n, totalPages: numPages };
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(flush, SAVE_DELAY);
    },
    [numPages, flush],
  );

  // کیبورد: جهت فلش‌ها مطابق دکمه‌های صفحه (راست = قبلی، چپ = بعدی)
  useEffect(() => {
    const onKey = (e) => {
      if (e.target instanceof HTMLInputElement) return;
      if (e.key === "PageDown") goTo(pageNo + 1);
      else if (e.key === "PageUp") goTo(pageNo - 1);
      else if (zoom <= 1 && e.key === "ArrowLeft") goTo(pageNo + 1);
      else if (zoom <= 1 && e.key === "ArrowRight") goTo(pageNo - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, pageNo, zoom]);

  //   تغییر بزرگ‌نمایی با محدود کردن بین ZOOM_MIN و ZOOM_MAX و افزایش/کاهش به اندازه‌ی ZOOM_STEP
  const changeZoom = (delta) =>
    setZoom((z) =>
      Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +(z + delta).toFixed(2))),
    );

  const failure = error ?? renderError;
  const percent = numPages ? Math.round((pageNo / numPages) * 100) : 0;
  const iconBtn = `${buttonStyles("ghost", "sm")} size-9 !px-0`;

  //  رندر کامپوننت اصلی خواننده با هدر، نوار پیشرفت، و محتوای PDF یا پیام خطا/بارگذاری
  return (
    <div className="flex h-dvh flex-col bg-paper-2">
      <header className="border-b border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Link
              to={`/books/${bookId}`}
              className={buttonStyles("ghost", "sm")}
            >
              <ArrowRight className="size-4" />
              <span className="hidden sm:inline">بازگشت</span>
            </Link>
            <h1 className="truncate text-sm font-bold text-brand-800">
              {title}
            </h1>
          </div>

          {doc && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                {/* در RTL «قبلی» سمت راست است */}
                <button
                  type="button"
                  className={iconBtn}
                  disabled={pageNo <= 1}
                  onClick={() => goTo(pageNo - 1)}
                  aria-label="صفحه‌ی قبل"
                >
                  <ChevronRight className="size-4" />
                </button>
                <PageInput page={pageNo} numPages={numPages} onGo={goTo} />
                <span className="text-sm text-muted">از {fa(numPages)}</span>
                <button
                  type="button"
                  className={iconBtn}
                  disabled={pageNo >= numPages}
                  onClick={() => goTo(pageNo + 1)}
                  aria-label="صفحه‌ی بعد"
                >
                  <ChevronLeft className="size-4" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className={iconBtn}
                  disabled={zoom <= ZOOM_MIN}
                  onClick={() => changeZoom(-ZOOM_STEP)}
                  aria-label="کوچک‌نمایی"
                >
                  <ZoomOut className="size-4" />
                </button>
                <span className="w-12 text-center text-xs text-muted">
                  {fa(Math.round(zoom * 100))}٪
                </span>
                <button
                  type="button"
                  className={iconBtn}
                  disabled={zoom >= ZOOM_MAX}
                  onClick={() => changeZoom(ZOOM_STEP)}
                  aria-label="بزرگ‌نمایی"
                >
                  <ZoomIn className="size-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {doc && (
          <div className="h-1 bg-paper-2" aria-hidden="true">
            <div
              className="h-full bg-brand-600 transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
      </header>

      <main ref={mainRef} dir="ltr" className="flex-1 overflow-auto p-4">
        {failure ? (
          <Notice bookId={bookId} {...describe(failure)} />
        ) : loading ? (
          <div
            dir="rtl"
            className="mt-24 flex flex-col items-center gap-3 text-muted"
          >
            <Loader2 className="size-8 animate-spin text-brand-700" />
            <p className="text-sm">در حال بارگذاری کتاب...</p>
          </div>
        ) : (
          <PdfPage
            doc={doc}
            pageNumber={pageNo}
            zoom={zoom}
            containerWidth={width}
            onError={setRenderError}
          />
        )}
      </main>
    </div>
  );
}

// صفحه‌ی خواننده که کتاب را با استفاده از usePdfDocument بارگذاری می‌کند و پیشرفت مطالعه را مدیریت می‌کند
export default function ReaderPage() {
  const { bookId } = useParams();

  const bookQ = useQuery({
    queryKey: ["book", bookId],
    queryFn: () => getBook(bookId),
  });
  // همیشه تازه، تا از آخرین صفحه‌ی ذخیره‌شده شروع شود
  const progressQ = useQuery({
    queryKey: ["reading", "book", bookId],
    queryFn: () => getProgress(bookId),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });

  //   مدیریت وضعیت پیشرفت مطالعه
  if (progressQ.isPending) return <FullPageSpinner />;
  if (progressQ.isError) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <ErrorState
          error={progressQ.error}
          onRetry={() => progressQ.refetch()}
        />
        <div className="mt-4 text-center">
          <Link to="/books" className={buttonStyles("outline")}>
            بازگشت به کتاب‌ها
          </Link>
        </div>
      </div>
    );
  }

  //   اگر کتاب پیدا نشد یا خطایی رخ داد، پیام مناسب را نمایش می‌دهد
  return (
    <Reader
      key={bookId}
      bookId={bookId}
      title={bookQ.data?.book?.title ?? "کتاب"}
      initialPage={progressQ.data.progress.lastPage}
    />
  );
}
