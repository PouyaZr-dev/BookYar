import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const api = axios.create({ baseURL: `${API_URL}/api` });

// توکن را خودکار در هر درخواست می‌گذارد
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// اگر توکن نامعتبر/منقضی بود، کاربر را خارج می‌کند
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || "";

    const isAuthForm = [
      "/auth/login",
      "/auth/register",
      "/users/change-password",
    ].some((p) => url.startsWith(p));

    if (error.response?.status === 401 && !isAuthForm) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth:logout")); // AuthContext گوش می‌دهد
    }
    return Promise.reject(error);
  },
);

export default api;

// پیام خطای بک‌اند برای نمایش در toast
export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || "Something went wrong";

//
export const imageUrl = (path) => {
  if (!path || path === "no--photo.jpg") return null;
  if (path.startsWith("http")) return path;

  const formattedPath = path.startsWith("/") ? path : `/uploads/${path}`;

  return `${API_URL}${formattedPath}`;
};
