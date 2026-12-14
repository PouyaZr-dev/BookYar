import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Mail, Lock } from "lucide-react";
import { loginUser } from "../../api/auth";
import { useAuth } from "../../hooks/useAuth";
import { errorText } from "../../utils/errors";
import AuthLayout from "../../components/auth/AuthLayout";
import AuthField from "../../components/auth/AuthField";
import AuthError from "../../components/auth/AuthError";
import SubmitButton from "../../components/auth/SubmitButton";

export default function LoginPage() {
  const { login } = useAuth();
  const [serverError, setServerError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: "", password: "" } });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const data = await loginUser({
        email: values.email.trim(),
        password: values.password,
      });
      toast.success(`خوش آمدی ${data.user.name}`);
      // GuestRoute بعد از ست شدن کاربر، خودش به مقصد هدایت می‌کند
      login(data);
    } catch (err) {
      setServerError(errorText(err));
    }
  };

  return (
    <AuthLayout>
      <h2 className="text-2xl font-extrabold text-brand-800 sm:text-3xl">
        خوش آمدی
      </h2>
      <p className="mb-8 mt-1 text-sm text-muted">
        برای ورود به حساب کاربری‌ات اطلاعات زیر را وارد کن.
      </p>

      <AuthError message={serverError} />

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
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
          label="رمز عبور"
          icon={Lock}
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password", {
            required: "رمز عبور را وارد کن",
            minLength: {
              value: 6,
              message: "رمز عبور باید حداقل ۶ کاراکتر باشد",
            },
          })}
        />
        <SubmitButton loading={isSubmitting} loadingText="در حال ورود...">
          ورود
        </SubmitButton>
      </form>

      <p className="mt-8 text-center text-sm text-muted">
        هنوز حساب نداری؟{" "}
        <Link
          to="/register"
          className="font-semibold text-brand-700 hover:text-brand-800"
        >
          ثبت‌نام
        </Link>
      </p>
    </AuthLayout>
  );
}
