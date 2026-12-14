import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/routing/ProtectedRoute";
import AdminRoute from "./components/routing/AdminRoute";
import GuestRoute from "./components/routing/GuestRoute";
import AppLayout from "./components/layout/AppLayout";
import AdminLayout from "./components/admin/AdminLayout";
import PageTitle from "./components/ui/PageTitle";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import HomePage from "./pages/home/HomePage";
import BooksPage from "./pages/books/BooksPage";
import BookDetailPage from "./pages/books/BookDetailPage";
// import MyLoansPage from "./pages/loans/MyLoansPage";
import MyLoansPage from "./components/loans/MyLoansPage";
// import ReaderPage from "./pages/reader/ReaderPage";
import ReaderPage from "./components/reader/ReaderPage";
import ContinueReadingPage from "./pages/reader/ContinueReadingPage";
import WishlistPage from "./pages/wishlist/WishlistPage";
import ReservationsPage from "./pages/reservations/ReservationsPage";
import ProfilePage from "./pages/profile/ProfilePage";
import DashboardPage from "./pages/admin/DashboardPage";
import AdminLoansPage from "./pages/admin/AdminLoansPage";
import AdminBooksPage from "./pages/admin/AdminBooksPage";
import AdminBookFormPage from "./pages/admin/AdminBookFormPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import NotFound from "./pages/NotFound";

// عنوان تب را کنار صفحه تنظیم می‌کند
const page = (title, element) => (
  <>
    <PageTitle>{title}</PageTitle>
    {element}
  </>
);

export default function App() {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
        <Route path="/login" element={page("ورود", <LoginPage />)} />
        <Route path="/register" element={page("ثبت‌نام", <RegisterPage />)} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={page("خانه", <HomePage />)} />
          <Route path="books" element={page("کتاب‌ها", <BooksPage />)} />
          {/* عنوان این صفحه را خودش با نام کتاب تنظیم می‌کند */}
          <Route path="books/:id" element={<BookDetailPage />} />
          <Route
            path="my-loans"
            element={page("امانت‌های من", <MyLoansPage />)}
          />
          <Route
            path="reading"
            element={page("ادامه‌ی مطالعه", <ContinueReadingPage />)}
          />
          <Route
            path="wishlist"
            element={page("علاقه‌مندی‌ها", <WishlistPage />)}
          />
          <Route
            path="reservations"
            element={page("رزروها", <ReservationsPage />)}
          />
          <Route path="profile" element={page("پروفایل", <ProfilePage />)} />

          <Route element={<AdminRoute />}>
            <Route path="admin" element={page("پنل مدیریت", <AdminLayout />)}>
              <Route index element={<DashboardPage />} />
              <Route path="loans" element={<AdminLoansPage />} />
              <Route path="books" element={<AdminBooksPage />} />
              <Route path="books/new" element={<AdminBookFormPage />} />
              <Route path="books/:id/edit" element={<AdminBookFormPage />} />
              <Route path="users" element={<AdminUsersPage />} />
            </Route>
          </Route>
        </Route>

        {/* خواننده‌ی PDF تمام‌صفحه و بدون هدر */}
        <Route
          path="read/:bookId"
          element={page("خواندن کتاب", <ReaderPage />)}
        />
      </Route>

      <Route path="*" element={page("صفحه پیدا نشد", <NotFound />)} />
    </Routes>
  );
}
