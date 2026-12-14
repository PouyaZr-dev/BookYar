import { NavLink, Link, Outlet } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Library,
  BookOpen,
  BookMarked,
  Bookmark,
  Heart,
  Clock,
  LayoutDashboard,
  LogOut,
  User,
} from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { getMyLoans } from "../../api/loans";
import { getMyReservations } from "../../api/reservations";
import { ACTIVE_STATUSES } from "../../utils/loans";
import { fa } from "../../utils/format";

const navClass = ({ isActive }) =>
  `flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-brand-50 text-brand-700"
      : "text-muted hover:bg-paper-2 hover:text-ink"
  }`;

export default function AppLayout() {
  const { user, isAdmin, logout } = useAuth();

  // کلیدها با صفحه‌های امانت و رزرو مشترک است، پس درخواست اضافه‌ای نمی‌رود
  const loansQ = useQuery({
    queryKey: ["my-loans", "active"],
    queryFn: () => getMyLoans({ status: ACTIVE_STATUSES }),
  });
  const resQ = useQuery({
    queryKey: ["reservation", "list"],
    queryFn: getMyReservations,
    refetchInterval: 60_000,
  });

  const overdue = (loansQ.data?.loans ?? []).filter(
    (l) => l.status === "overdue",
  ).length;
  const notified = (resQ.data?.reservations ?? []).filter(
    (r) => r.status === "notified",
  ).length;

  const links = [
    { to: "/books", label: "کتاب‌ها", icon: BookOpen },
    {
      to: "/my-loans",
      label: "امانت‌های من",
      icon: BookMarked,
      badge: overdue,
      tone: "red",
    },
    { to: "/reading", label: "ادامه‌ی مطالعه", icon: Bookmark },
    { to: "/wishlist", label: "علاقه‌مندی‌ها", icon: Heart },
    {
      to: "/reservations",
      label: "رزروها",
      icon: Clock,
      badge: notified,
      tone: "gold",
    },
  ];
  if (isAdmin) {
    links.push({ to: "/admin", label: "پنل مدیریت", icon: LayoutDashboard });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-brand-700 text-white">
              <Library className="size-5" />
            </span>
            <span className="text-lg font-extrabold text-brand-800">
              بوک‌یار
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <Link
              to="/profile"
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-muted hover:bg-paper-2 hover:text-ink"
            >
              <User className="size-4" />
              <span className="max-w-32 truncate">{user?.name}</span>
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-muted hover:bg-paper-2 hover:text-ink"
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">خروج</span>
            </button>
          </div>
        </div>

        <nav className="mx-auto max-w-6xl overflow-x-auto px-4 pb-2">
          <div className="flex gap-1">
            {links.map(({ to, label, icon: Icon, badge, tone }) => (
              <NavLink key={to} to={to} className={navClass}>
                <Icon className="size-4" />
                {label}
                {badge > 0 && (
                  <span
                    className={`flex min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white ${
                      tone === "gold" ? "bg-gold-500" : "bg-red-500"
                    }`}
                  >
                    {fa(badge)}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
