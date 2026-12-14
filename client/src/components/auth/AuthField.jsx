import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";

// ref و onChange/onBlur/name از register() مستقیم پاس داده می‌شوند
export default function AuthField({
  label,
  icon: Icon,
  error,
  type = "text",
  ref,
  ...props
}) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3.5 text-muted">
            <Icon className="size-4" />
          </span>
        )}
        <input
          id={id}
          ref={ref}
          type={isPassword && show ? "text" : type}
          aria-invalid={error ? true : undefined}
          className={`w-full rounded-xl border bg-white py-2.5 text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 ${
            Icon ? "ps-10" : "ps-3.5"
          } ${isPassword ? "pe-10" : "pe-3.5"} ${
            error
              ? "border-red-500 focus:ring-red-500/20"
              : "border-line focus:border-brand-600 focus:ring-brand-600/20"
          }`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "پنهان کردن رمز" : "نمایش رمز"}
            className="absolute inset-y-0 end-0 flex items-center pe-3.5 text-muted hover:text-ink"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
