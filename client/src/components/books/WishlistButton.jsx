import { Heart } from "lucide-react";

export default function WishlistButton({ wished, onToggle, className = "" }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={wished}
      aria-label={wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
      className={`flex size-9 items-center justify-center rounded-full bg-white/90 shadow-sm backdrop-blur transition-transform hover:scale-110 ${className}`}
    >
      <Heart
        className={`size-4.5 ${wished ? "fill-red-500 text-red-500" : "text-muted"}`}
      />
    </button>
  );
}
