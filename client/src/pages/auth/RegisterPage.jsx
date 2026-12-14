import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Mail, Lock, User, Phone } from "lucide-react";
import { registerUser } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";
import { errorText } from "../../utils/errors";
import AuthLayout from "../../components/auth/AuthLayout";
import AuthField from "../../components/auth/AuthField";
import AuthError from "../../components/auth/AuthError";
import SubmitButton from "../../components/auth/SubmitButton";

export default function RegisterPage() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const data = await registerUser({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        password: values.password,
      });
      toast.success("ثبت‌نام با موفقیت انجام شد");
      login(data);
    } catch (err) {
      setServerError(errorText(err));
    }
  };

  return (
    <AuthLayout>
      <h2 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
        ساخت حساب کاربری
      </h2>
      <p className="mb-8 mt-1 text-sm text-muted">
        چند ثانیه وقت بگذار و به بوک‌یار بپیوند.
      </p>

      <AuthError message={serverError} />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <AuthField
          label="نام و نام خانوادگی"
          icon={User}
          autoComplete="name"
          placeholder="مثلاً علی رضایی"
          error={errors.name?.message}
          {...register("name", {
            required: "نام را وارد کن",
            minLength: { value: 2, message: "نام خیلی کوتاه است" },
          })}
        />
        <AuthField
          label="ایمیل"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          error={errors.email?.message}
          {...register("email", {
            required: "ایمیل را وارد کن",
            pattern: {
              value: /^\S+@\S+\.\S+$/,
              message: "ایمیل معتبر نیست",
            },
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
        <AuthField
          label="رمز عبور"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          placeholder="حداقل ۶ کاراکتر"
          error={errors.password?.message}
          {...register("password", {
            required: "رمز عبور را وارد کن",
            minLength: {
              value: 6,
              message: "رمز عبور باید حداقل ۶ کاراکتر باشد",
            },
          })}
        />
        <AuthField
          label="تکرار رمز عبور"
          icon={Lock}
          type="password"
          autoComplete="new-password"
          placeholder="رمز را دوباره وارد کن"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword", {
            required: "تکرار رمز را وارد کن",
            validate: (v) =>
              v === getValues("password") || "رمزها با هم یکسان نیستند",
          })}
        />
        <SubmitButton loading={isSubmitting} loadingText="در حال ثبت‌نام...">
          ثبت‌نام
        </SubmitButton>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        قبلاً ثبت‌نام کرده‌ای؟{" "}
        <Link
          to="/login"
          className="font-semibold text-brand-700 hover:text-brand-800"
        >
          ورود
        </Link>
      </p>
    </AuthLayout>
  );
}
