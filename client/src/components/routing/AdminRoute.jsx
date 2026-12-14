import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

// AdminRoute یک کامپوننت است که مسیرهای محافظت‌شده برای مدیران را مدیریت می‌کند. اگر کاربر مدیر باشد، مسیرهای فرزند رندر می‌شوند. در غیر این صورت، به صفحه اصلی هدایت می‌شود.
export default function AdminRoute() {
  const { isAdmin } = useAuth();
  return isAdmin ? <Outlet /> : <Navigate to="/" replace />;
}
