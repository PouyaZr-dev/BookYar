import { useEffect, useRef } from "react";

// عرض صفحه حداکثر ۹۰۰ پیکسل (در ۱۰۰٪ زوم)
const MAX_FIT_WIDTH = 900;

// یک کامپوننت برای رندر یک صفحه PDF روی یک canvas
export default function PdfPage({
  doc,
  pageNumber,
  zoom,
  containerWidth,
  onError,
}) {
  const canvasRef = useRef(null);
  const renderRef = useRef(null);

  //   استفاده از useEffect برای رندر صفحه PDF هر بار که doc، pageNumber، zoom یا containerWidth تغییر می‌کند
  useEffect(() => {
    if (!doc || !containerWidth) return;
    let cancelled = false;

    (async () => {
      // رندر قبلی روی همین canvas باید کامل لغو شود
      const prev = renderRef.current;
      if (prev) {
        prev.cancel();
        await prev.promise.catch(() => {});
      }
      if (cancelled) return;

      const page = await doc.getPage(pageNumber);
      if (cancelled) return;

      const fitWidth = Math.min(
        Math.max(containerWidth - 32, 200),
        MAX_FIT_WIDTH,
      );
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({
        scale: (fitWidth / base.width) * zoom,
      });

      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const task = page.render({
        canvas,
        canvasContext: ctx,
        viewport,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null,
      });
      renderRef.current = task;
      await task.promise;
    })().catch((err) => {
      if (err?.name === "RenderingCancelledException") return;
      if (!cancelled) onError(err);
    });

    return () => {
      cancelled = true;
      renderRef.current?.cancel();
    };
  }, [doc, pageNumber, zoom, containerWidth, onError]);

  //   بازگرداندن یک عنصر canvas که صفحه PDF روی آن رندر می‌شود
  return (
    <canvas
      ref={canvasRef}
      className="mx-auto block bg-white shadow-lg shadow-brand-900/10"
    />
  );
}
