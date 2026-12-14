import { Component } from "react";
import { AlertTriangle } from "lucide-react";

// خطای غیرمنتظره‌ی رندر به‌جای صفحه‌ی سفید، پیام قابل‌فهم نشان می‌دهد
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("UI error:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div
        dir="rtl"
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-paper px-6 text-center"
      >
        <span className="flex size-16 items-center justify-center rounded-full bg-red-50 text-red-500">
          <AlertTriangle className="size-8" />
        </span>
        <h1 className="text-xl font-bold text-brand-800">مشکلی پیش آمد</h1>
        <p className="max-w-sm text-sm text-muted">
          خطای غیرمنتظره‌ای رخ داد. صفحه را دوباره بارگذاری کن؛ اگر مشکل ادامه
          داشت بعداً امتحان کن.
        </p>
        {import.meta.env.DEV && (
          <pre
            dir="ltr"
            className="max-w-xl overflow-auto rounded-xl bg-white p-3 text-start text-xs text-red-600"
          >
            {String(this.state.error?.message ?? this.state.error)}
          </pre>
        )}
        <div className="mt-2 flex gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-800"
          >
            بارگذاری دوباره
          </button>
          <a
            href="/"
            className="rounded-xl border border-line bg-white px-5 py-2.5 text-sm font-medium text-ink hover:bg-paper-2"
          >
            صفحه‌ی خانه
          </a>
        </div>
      </div>
    );
  }
}
