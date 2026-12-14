const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 disabled:cursor-not-allowed disabled:opacity-60";

const variants = {
  primary: "bg-brand-700 text-white hover:bg-brand-800",
  outline: "border border-line bg-white text-ink hover:bg-paper-2",
  ghost: "text-muted hover:bg-paper-2 hover:text-ink",
  danger: "border border-red-200 bg-white text-red-600 hover:bg-red-50",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2.5 text-sm",
};

export const buttonStyles = (variant = "primary", size = "md") =>
  `${base} ${variants[variant]} ${sizes[size]}`;
