import { useId } from "react";

// Tag می‌تواند input، textarea یا select باشد. ref و props از register() می‌آیند
export default function Field({
  label,
  error,
  hint,
  required,
  as: Tag = "input",
  ref,
  className = "",
  ...props
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </label>
      <Tag
        id={id}
        ref={ref}
        aria-invalid={error ? true : undefined}
        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:outline-none focus:ring-2 ${
          error
            ? "border-red-500 focus:ring-red-500/20"
            : "border-line focus:border-brand-600 focus:ring-brand-600/20"
        }`}
        {...props}
      />
      {error ? (
        <p className="mt-1.5 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
