import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { getWishlist } from "../../api/wishlist";
import { useWishlist } from "../../hooks/useWishList";
import { fa } from "../../utils/format";
import BookCard from "../../components/books/BookCard";
import BookCardSkeleton from "../../components/books/BookCardSkeleton";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import { buttonStyles } from "../../components/ui/button-styles";

export default function WishlistPage() {
  const wishlist = useWishlist();
  const q = useQuery({
    queryKey: ["wishlist", "list"],
    queryFn: getWishlist,
  });

  // با برداشتن قلب، کارت همان لحظه (بدون انتظار برای سرور) محو می‌شود
  const all = q.data?.books ?? [];
  const books = wishlist.ready ? all.filter((b) => wishlist.has(b._id)) : all;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-brand-800">
          علاقه‌مندی‌ها
        </h1>
        {q.data && (
          <p className="text-sm text-muted">{fa(books.length)} کتاب</p>
        )}
      </div>

      {q.isPending ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <BookCardSkeleton key={i} />
          ))}
        </div>
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : books.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="لیست علاقه‌مندی‌هایت خالی است"
          text="روی قلب کتاب‌ها بزن تا بعداً راحت پیدایشان کنی."
          action={
            <Link to="/books" className={buttonStyles("primary")}>
              مرور کتاب‌ها
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {books.map((book) => (
            <BookCard
              key={book._id}
              book={book}
              wished
              onToggleWish={() => wishlist.toggle(book._id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
