import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import FullPageSpinner from "../auth/ui/FullPageSpinner";

// GuestRoute یک کامپوننت است که مسیرهای محافظت‌شده برای کاربران مهمان را مدیریت می‌کند. اگر کاربر وارد شده باشد، به مسیر مناسب هدایت می‌شود. اگر در حال بارگذاری باشد، یک اسپینر نمایش داده می‌شود. در غیر این صورت، مسیرهای فرزند رندر می‌شوند.
export default function GuestRoute() {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;
  if (user) {
    // اگر کاربر وارد شده باشد، به مسیر مناسب هدایت می‌شود. مسیر مقصد از state.location.state.from گرفته می‌شود یا به صورت پیش‌فرض به "/admin" برای مدیران و "/books" برای کاربران عادی هدایت می‌شود.
    const fromPath = location.state?.from?.pathname || location.state?.from;
    const defaultDest = isAdmin ? "/admin" : "/";

    const dest =
      !fromPath ||
      fromPath === "/" ||
      (isAdmin && fromPath.startsWith("/books"))
        ? defaultDest
        : location.state.from;
    return <Navigate to={dest} replace />;

    // const dest = location.state?.from ?? (isAdmin ? "/admin" : "/");
  }
  return <Outlet />;
}
