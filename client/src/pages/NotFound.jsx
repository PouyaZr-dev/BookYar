import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 text-center">
      <p className="text-6xl font-extrabold text-brand-700">۴۰۴</p>
      <p className="text-muted">صفحه‌ای که دنبالش بودی پیدا نشد.</p>
      <Link
        to="/"
        className="mt-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-800"
      >
        بازگشت به خانه
      </Link>
    </div>
  );
}
