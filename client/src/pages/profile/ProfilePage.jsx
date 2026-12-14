import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import {
  BookMarked,
  Clock,
  Heart,
  Lock,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { fetchMe } from "../../api/auth";
import { getMyLoans } from "../../api/loans";
import { getMyReservations } from "../../api/reservations";
import { changePassword, updateProfile } from "../../api/users";
import { getWishlistIds } from "../../api/wishlist";
import { useAuth } from "../../hooks/useAuth";
import { errorText } from "../../utils/errors";
import { fa, formatDate } from "../../utils/format";
import { ACTIVE_STATUSES } from "../../utils/loans";
import AuthError from "../../components/auth/AuthError";
import AuthField from "../../components/auth/AuthField";
import Button from "../../components/ui/Button";

const card = "rounded-2xl border border-line bg-white p-6";

function MiniStat({ to, icon: Icon, label, value }) {
  return (
    <Link
      to={to}
      className="flex flex-col items-center gap-1 rounded-2xl border border-line bg-white p-4 text-center transition-colors hover:bg-paper-2"
    >
      <Icon className="size-5 text-brand-700" />
      <span className="text-xl font-extrabold text-ink">
        {value === undefined ? "…" : fa(value)}
      </span>
      <span className="text-xs text-muted">{label}</span>
    </Link>
  );
}

function ProfileForm({ me }) {
  const qc = useQueryClient();
  const { updateUser } = useAuth();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: { name: me.name ?? "", phone: me.phone ?? "" },
  });

  const save = useMutation({
    mutationFn: updateProfile,
    onSuccess: ({ user: u }) => {
      updateUser({ name: u.name, phone: u.phone });
      qc.invalidateQueries({ queryKey: ["me"] });
      reset({ name: u.name, phone: u.phone ?? "" });
      toast.success("پروفایل ذخیره شد.");
    },
    onError: (err) => setServerError(errorText(err)),
  });

  const onSubmit = (v) => {
    setServerError("");
    save.mutate({ name: v.name.trim(), phone: v.phone.trim() });
  };

  return (
    <section className={card}>
      <h2 className="mb-1 font-bold text-ink">اطلاعات حساب</h2>
      <p className="mb-5 text-sm text-muted">
        ایمیل برای ورود استفاده می‌شود و قابل تغییر نیست.
      </p>

      <AuthError message={serverError} />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <AuthField
          label="نام و نام خانوادگی"
          icon={User}
          autoComplete="name"
          error={errors.name?.message}
          {...register("name", {
            required: "نام را وارد کن",
            minLength: { value: 2, message: "نام خیلی کوتاه است" },
          })}
        />
        <AuthField
          label="شماره موبایل (اختیاری)"
          icon={Phone}
          type="tel"
          autoComplete="tel"
          placeholder="09123456789"
          error={errors.phone?.message}
          {...register("phone", {
            pattern: {
              value: /^(\+98|0)?9\d{9}$/,
              message: "شماره موبایل معتبر نیست (مثال: 09123456789)",
            },
          })}
        />
        <Button type="submit" loading={save.isPending} disabled={!isDirty}>
          ذخیره‌ی تغییرات
        </Button>
      </form>
    </section>
  );
}

function PasswordForm() {
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors },
  } = useForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const change = useMutation({
    mutationFn: changePassword,
    onSuccess: () => {
      reset();
      toast.success("رمز عبور تغییر کرد.");
    },
    onError: (err) => setServerError(errorText(err)),
  });

  const onSubmit = (v) => {
    setServerError("");
    change.mutate({
      currentPassword: v.currentPassword,
      newPassword: v.newPassword,
    });
  };

  return (
    <section className={card}>
      <h2 className="mb-1 font-bold text-ink">تغییر رمز عبور</h2>
      <p className="mb-5 text-sm text-muted">
        رمز جدید باید حداقل ۶ کاراکتر باشد.
      </p>

      <AuthError message={serverError} />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <AuthField
          label="رمز عبور فعلی"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register("currentPassword", {
            required: "رمز فعلی را وارد کن",
          })}
        />
        <AuthField
          label="رمز عبور جدید"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          {...register("newPassword", {
            required: "رمز جدید را وارد کن",
            minLength: {
              value: 6,
              message: "رمز عبور باید حداقل ۶ کاراکتر باشد",
            },
            validate: (v) =>
              v !== getValues("currentPassword") ||
              "رمز جدید باید با رمز فعلی متفاوت باشد",
          })}
        />
        <AuthField
          label="تکرار رمز جدید"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword", {
            required: "تکرار رمز را وارد کن",
            validate: (v) =>
              v === getValues("newPassword") || "رمزها با هم یکسان نیستند",
          })}
        />
        <Button type="submit" loading={change.isPending}>
          تغییر رمز عبور
        </Button>
      </form>
    </section>
  );
}

export default function ProfilePage() {
  const { user, isAdmin } = useAuth();

  // /auth/me اطلاعات کامل‌تر (مثل تاریخ عضویت) را دارد
  const meQ = useQuery({ queryKey: ["me"], queryFn: fetchMe });
  const me = meQ.data?.user ?? user;

  // کلیدهای مشترک با بقیه‌ی صفحه‌ها، پس درخواست اضافه‌ای نمی‌رود
  const loansQ = useQuery({
    queryKey: ["my-loans", "active"],
    queryFn: () => getMyLoans({ status: ACTIVE_STATUSES }),
  });
  const resQ = useQuery({
    queryKey: ["reservation", "list"],
    queryFn: getMyReservations,
  });
  const wishQ = useQuery({
    queryKey: ["wishlist", "ids"],
    queryFn: getWishlistIds,
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-brand-800">پروفایل</h1>

      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="space-y-4">
          <div className={`${card} text-center`}>
            <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-brand-700 text-3xl font-extrabold text-white">
              {me.name?.trim().charAt(0)}
            </span>
            <h2 className="mt-4 text-lg font-bold text-ink">{me.name}</h2>
            <p dir="ltr" className="truncate text-sm text-muted">
              {me.email}
            </p>
            <span
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                isAdmin
                  ? "bg-gold-300/25 text-gold-600"
                  : "bg-brand-50 text-brand-700"
              }`}
            >
              {isAdmin && <ShieldCheck className="size-3.5" />}
              {isAdmin ? "ادمین" : "کاربر"}
            </span>
            {me.createdAt && (
              <p className="mt-4 text-xs text-muted">
                عضو از {formatDate(me.createdAt)}
              </p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <MiniStat
              to="/my-loans"
              icon={BookMarked}
              label="امانت فعال"
              value={loansQ.data?.loans.length}
            />
            <MiniStat
              to="/reservations"
              icon={Clock}
              label="رزرو"
              value={resQ.data?.reservations.length}
            />
            <MiniStat
              to="/wishlist"
              icon={Heart}
              label="علاقه‌مندی"
              value={wishQ.data?.ids.length}
            />
          </div>
        </aside>

        <div className="space-y-6">
          <ProfileForm me={me} />
          <PasswordForm />
        </div>
      </div>
    </div>
  );
}
