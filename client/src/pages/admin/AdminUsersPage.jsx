import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Search, SearchX, Trash2 } from "lucide-react";
import { deleteUser, getUsers, updateUserRole } from "../../api/users";
import { useAuth } from "../../hooks/useAuth";
import { errorText } from "../../utils/errors";
import { fa, formatDate } from "../../utils/format";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Pagination from "../../components/ui/Pagination";

const PER_PAGE = 15;

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const { user: me } = useAuth();
  const [text, setText] = useState("");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const q = useQuery({ queryKey: ["admin", "users"], queryFn: getUsers });

  const needle = text.trim().toLowerCase();
  const all = q.data?.users ?? [];
  const filtered = needle
    ? all.filter(
        (u) =>
          u.name.toLowerCase().includes(needle) ||
          u.email.toLowerCase().includes(needle),
      )
    : all;
  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const roleMut = useMutation({
    mutationFn: ({ id, role }) => updateUserRole(id, role),
    onSuccess: () => {
      toast.success("نقش کاربر به‌روز شد.");
      refresh();
    },
    onError: (err) => {
      toast.error(errorText(err));
      refresh();
    },
  });

  const deleteMut = useMutation({
    mutationFn: (u) => deleteUser(u._id),
    onSuccess: () => {
      toast.success("کاربر حذف شد.");
      setDeleteTarget(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorText(err));
      setDeleteTarget(null);
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-64 flex-1">
          <span className="pointer-events-none absolute inset-y-0 inset-s-0 flex items-center ps-3.5 text-muted">
            <Search className="size-4" />
          </span>
          <input
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setPage(1);
            }}
            placeholder="جست‌وجوی نام یا ایمیل"
            className="w-full rounded-xl border border-line bg-white py-2.5 ps-10 pe-3.5 text-sm text-ink focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          />
        </div>
        {q.data && (
          <p className="text-sm text-muted">{fa(filtered.length)} کاربر</p>
        )}
      </div>

      {q.isPending ? (
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-white" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title="کاربری پیدا نشد"
          text="عبارت جست‌وجو را تغییر بده."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-180 text-sm">
            <thead className="bg-paper text-xs text-muted">
              <tr>
                {["کاربر", "تلفن", "نقش", "تاریخ عضویت", ""].map((h, i) => (
                  <th key={i} className="px-4 py-3 text-start font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((u) => {
                const isSelf = u._id === me?.id;
                const changing =
                  roleMut.isPending && roleMut.variables?.id === u._id;
                return (
                  <tr key={u._id}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 font-bold text-brand-700">
                          {u.name.trim().charAt(0)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">
                            {u.name}
                            {isSelf && (
                              <span className="ms-1 text-xs font-normal text-muted">
                                (تو)
                              </span>
                            )}
                          </p>
                          <span
                            dir="ltr"
                            className="inline-block text-xs text-muted"
                          >
                            {u.email}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">
                      {u.phone ? (
                        <span dir="ltr" className="inline-block">
                          {u.phone}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={isSelf || changing}
                        onChange={(e) =>
                          roleMut.mutate({ id: u._id, role: e.target.value })
                        }
                        aria-label={`نقش ${u.name}`}
                        className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm text-ink focus:border-brand-600 focus:outline-none disabled:opacity-60"
                      >
                        <option value="user">کاربر</option>
                        <option value="admin">ادمین</option>
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => setDeleteTarget(u)}
                        aria-label={`حذف ${u.name}`}
                        className="inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={current} pages={pages} onChange={setPage} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف کاربر"
        text={`حساب «${deleteTarget?.name ?? ""}» برای همیشه حذف می‌شود. کاربری که امانت فعال دارد حذف نمی‌شود. مطمئنی؟`}
        confirmLabel="حذف کاربر"
        loading={deleteMut.isPending}
        onConfirm={() => deleteMut.mutate(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
