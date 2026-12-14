import { useEffect, useRef } from "react";
import Button from "./Button";

// یک دیالوگ تأیید برای تأیید عملیات‌های مهم
export default function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = "تأیید",
  loading = false,
  onConfirm,
  onCancel,
}) {
  const ref = useRef(null);

  //   استفاده از useEffect برای باز و بسته کردن دیالوگ بر اساس prop open
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  // بستن دیالوگ هنگام کلیک خارج از آن
  return (
    <dialog
      ref={ref}
      onClose={onCancel}
      className="m-auto w-[90%] max-w-sm rounded-2xl border border-line bg-white p-6 text-ink shadow-xl backdrop:bg-black/40"
    >
      <h3 className="text-lg font-bold text-brand-800">{title}</h3>
      {text && <p className="mt-2 text-sm leading-7 text-muted">{text}</p>}
      <div className="mt-6 flex gap-2">
        <Button onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={loading}>
          انصراف
        </Button>
      </div>
    </dialog>
  );
}
