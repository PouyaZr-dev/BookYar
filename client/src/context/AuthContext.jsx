import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchMe } from "../api/auth";
import { AuthContext } from "./auth-context";

// login یعنی id و /auth/me یعنی _id؛ همیشه id داشته باشیم
const normalize = (u) => (u ? { ...u, id: u.id ?? u._id } : null);

const readUser = () => {
  if (!localStorage.getItem("token")) return null;
  try {
    return normalize(JSON.parse(localStorage.getItem("user")));
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  // فقط وقتی توکن داریم باید منتظر تأیید سرور بمانیم
  const [loading, setLoading] = useState(() =>
    Boolean(localStorage.getItem("token")),
  );

  const clear = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }, []);

  // تأیید توکن با سرور هنگام بالا آمدن اپ
  useEffect(() => {
    if (!localStorage.getItem("token")) return;
    let alive = true;
    fetchMe()
      .then(({ user: me }) => {
        if (!alive) return;
        const u = normalize(me);
        localStorage.setItem("user", JSON.stringify(u));
        setUser(u);
      })
      .catch(() => {}) // خطای 401 را interceptor با رویداد auth:logout مدیریت می‌کند
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // interceptor در axios.js هنگام 401 این رویداد را می‌فرستد
  useEffect(() => {
    window.addEventListener("auth:logout", clear);
    return () => window.removeEventListener("auth:logout", clear);
  }, [clear]);

  // data همان پاسخ API لاگین/ثبت‌نام است: { token, user }
  const login = useCallback(({ token, user: u }) => {
    const nu = normalize(u);
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(nu));
    setUser(nu);
  }, []);

  // بعد از ویرایش پروفایل
  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      const next = normalize({ ...prev, ...patch });
      localStorage.setItem("user", JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAdmin: user?.role === "admin",
      login,
      logout: clear,
      updateUser,
    }),
    [user, loading, login, clear, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
