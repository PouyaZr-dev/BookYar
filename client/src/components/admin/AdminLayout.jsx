import { NavLink, Outlet } from "react-router-dom";
import { BookMarked, Library, LayoutDashboard, Users } from "lucide-react";
import { usePendingReturns } from "../../hooks/usePendingReturns";
import { fa } from "../../utils/format";

const tabClass = ({ isActive }) =>
  `flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
    isActive
      ? "bg-brand-700 text-white"
      : "border border-line bg-white text-muted hover:bg-paper-2"
  }`;

export default function AdminLayout() {
  const pending = usePendingReturns();

  const tabs = [
    { to: "/admin", label: "داشبورد", icon: LayoutDashboard, end: true },
    { to: "/admin/loans", label: "امانت‌ها", icon: BookMarked, badge: pending },
    { to: "/admin/books", label: "کتاب‌ها", icon: Library },
    { to: "/admin/users", label: "کاربران", icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="mb-4 text-2xl font-extrabold text-brand-800">
          پنل مدیریت
        </h1>
        <nav className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink key={to} to={to} end={end} className={tabClass}>
              <Icon className="size-4" />
              {label}
              {badge > 0 && (
                <span className="flex min-w-5 items-center justify-center rounded-full bg-gold-500 px-1.5 text-[11px] font-bold text-white">
                  {fa(badge)}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
