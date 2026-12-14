import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import FullPageSpinner from "../auth/ui/FullPageSpinner";

// ProtectedRoute یک کامپوننت است که مسیرهای محافظت‌شده را مدیریت می‌کند. اگر کاربر وارد نشده باشد، به صفحه ورود هدایت می‌شود. اگر در حال بارگذاری باشد، یک اسپینر نمایش داده می‌شود. در غیر این صورت، مسیرهای فرزند را رندر می‌کند.
export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  //   اگر در حال بارگذاری هستیم، یک اسپینر تمام صفحه نمایش داده می‌شود. اگر کاربر وارد نشده باشد، به صفحه ورود هدایت می‌شود و مسیر فعلی در state ذخیره می‌شود تا بعد از ورود، کاربر به همان مسیر بازگردد. در غیر این صورت، مسیرهای فرزند رندر می‌شوند.
  if (loading) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
