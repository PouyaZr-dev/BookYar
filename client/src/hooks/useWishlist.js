import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  getWishlistIds,
  addToWishlist,
  removeFromWishlist,
} from "../api/wishlist";
import { errorText } from "../utils/errors";

const KEY = ["wishlist", "ids"];

// هوک برای مدیریت لیست علاقه‌مندی‌ها
export function useWishlist() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: KEY, queryFn: getWishlistIds });
  const ids = useMemo(() => new Set(data?.ids ?? []), [data]);

  //   ایجاد یک mutation برای افزودن یا حذف کتاب از لیست علاقه‌مندی‌ها
  const mutation = useMutation({
    mutationFn: ({ bookId, add }) =>
      add ? addToWishlist(bookId) : removeFromWishlist(bookId),
    onMutate: async ({ bookId, add }) => {
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData(KEY);
      qc.setQueryData(KEY, (old) => {
        const next = new Set(old?.ids ?? []);
        if (add) next.add(bookId);
        else next.delete(bookId);
        return { ...old, ids: [...next] };
      });
      return { prev };
    },
    // در صورت بروز خطا، داده‌ها را به حالت قبلی برگردانده و پیام خطا را نمایش می‌دهد
    onError: (err, _vars, ctx) => {
      qc.setQueryData(KEY, ctx?.prev);
      toast.error(errorText(err));
    },
    // پس از اتمام mutation، داده‌های کش شده را باطل می‌کند تا دوباره بارگذاری شوند
    onSettled: () => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: ["wishlist", "list"] });
    },
  });
  return {
    ready: data !== undefined,
    has: (bookId) => ids.has(bookId),
    toggle: (bookId) => mutation.mutate({ bookId, add: !ids.has(bookId) }),
  };
}
