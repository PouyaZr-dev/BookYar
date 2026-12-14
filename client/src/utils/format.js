const faNumber = new Intl.NumberFormat("fa-IR"); // ایجاد یک نمونه از Intl.NumberFormat برای فارسی کردن اعداد

const DAY = 24 * 60 * 60 * 1000; // یک روز به میلی‌ثانیه
export const fa = (n) => faNumber.format(Number(n) || 0); // تبدیل عدد به فرمت فارسی

export const daysUntil = (d) =>
  Math.ceil((new Date(d).getTime() - Date.now()) / DAY); //  محاسبه تعداد روزهای باقی‌مانده تا تاریخ داده شده
export const isPast = (d) => new Date(d).getTime() < Date.now(); // بررسی اینکه آیا تاریخ داده شده گذشته است یا خیر

// فارسی کردن تاریخ و زمان
export const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

// فارسی کردن تاریخ و زمان با ساعت و دقیقه
export const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("fa-IR", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

// ساعت باقی مانده تا تاریخ (حداقل 0)
export const hoursUntil = (d) =>
  Math.max(0, Math.ceil((new Date(d).getTime() - Date.now()) / 3_600_000));
