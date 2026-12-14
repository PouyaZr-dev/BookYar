import { useEffect, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { API_URL } from "../api/axios";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

// PDF محافظت‌شده را با توکن و Range از سرور می‌گیرد
export function usePdfDocument(bookId) {
  const [state, setState] = useState({ doc: null, error: null });

  useEffect(() => {
    const task = pdfjs.getDocument({
      url: `${API_URL}/api/books/${bookId}/read`,
      httpHeaders: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    let active = true;

    // استفاده از promise برای دریافت سند PDF و مدیریت خطاها
    task.promise
      .then((doc) => active && setState({ doc, error: null }))
      .catch((error) => active && setState({ doc: null, error }));

    return () => {
      active = false;
      task.destroy();
    };
  }, [bookId]);

  //   استفاده از useEffect برای باز و بسته کردن دیالوگ بر اساس prop open
  return { ...state, loading: !state.doc && !state.error };
}
