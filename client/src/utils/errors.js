import { getErrorMessage } from "../api/axios";
import { fa } from "./format";

const MESSAGES = {
  // احراز هویت
  "Invalid email or password": "ایمیل یا رمز عبور اشتباه است",
  "User already exists with this email":
    "کاربری با این ایمیل قبلاً ثبت‌نام کرده است",
  "Too many attempts, try again later":
    "تعداد تلاش‌ها زیاد بود؛ چند دقیقه بعد دوباره امتحان کن",
  "Too many requests, please try again later.":
    "تعداد تلاش‌ها زیاد بود؛ چند دقیقه بعد دوباره امتحان کن",
  "Please provide email and password": "ایمیل و رمز عبور را وارد کن",
  "Password must be at least 6 characters":
    "رمز عبور باید حداقل ۶ کاراکتر باشد",

  // کتاب، امانت و رزرو
  "Book not found": "کتاب پیدا نشد",
  "Invalid book id": "شناسه‌ی کتاب نامعتبر است",
  "Loan type is required (physical or digital)": "نوع امانت را انتخاب کن",
  "You cannot have more than 5 active loans":
    "حداکثر ۵ امانت فعال می‌توانی داشته باشی",
  "You already have an active loan for this book":
    "این کتاب هم‌اکنون در امانت توست",
  "No physical copy is available right now":
    "در حال حاضر نسخه‌ی چاپی موجود نیست",
  "Digital books do not need a reservation": "کتاب دیجیتال نیازی به رزرو ندارد",
  "This book has no physical copies": "این کتاب نسخه‌ی چاپی ندارد",
  "This book is available now; you can borrow it directly":
    "این کتاب هم‌اکنون موجود است؛ مستقیم امانت بگیر",
  "You already have this book": "این کتاب را هم‌اکنون در امانت داری",
  "You cannot have more than 5 active reservations":
    "حداکثر ۵ رزرو فعال می‌توانی داشته باشی",
  "You already have an active reservation for this book":
    "برای این کتاب رزرو فعال داری",
  "Reservation is no longer active": "این رزرو دیگر فعال نیست",
  "Reservation not found": "رزرو پیدا نشد",

  // تمدید و بازگشت
  "Only active loans can be renewed": "فقط امانت‌های فعال قابل تمدید هستند",
  "This loan has already been renewed once":
    "این امانت قبلاً یک‌بار تمدید شده است",
  "Overdue loans cannot be renewed. Please return the book":
    "امانت سررسیدشده تمدید نمی‌شود؛ لطفاً کتاب را برگردان",
  "This book is reserved by another member":
    "این کتاب توسط عضو دیگری رزرو شده و قابل تمدید نیست",
  "Loan was modified, please try again":
    "وضعیت امانت تغییر کرده است؛ دوباره تلاش کن",
  "Loan record not found": "امانت پیدا نشد",
  "Digital loans end automatically on the due date":
    "امانت دیجیتال در موعد مقرر خودکار پایان می‌یابد",
  "Return has already been requested": "درخواست بازگشت قبلاً ثبت شده است",
  "This loan is already returned": "این امانت قبلاً برگردانده شده است",
  "Book is already returned": "این امانت قبلاً برگردانده شده است",

  // کاربران
  "You cannot change your own role": "نقش خودت را نمی‌توانی تغییر دهی",
  "You cannot delete yourself": "نمی‌توانی حساب خودت را حذف کنی",
  "User has active loans": "این کاربر امانت فعال دارد و حذف نمی‌شود",
  "User not found": "کاربر پیدا نشد",
  "Invalid role": "نقش نامعتبر است",
  "Not authorized as an admin": "دسترسی مدیریتی نداری",

  // مدیریت کتاب‌ها
  "PDF file is required for digital books":
    "برای کتاب دیجیتال، فایل PDF الزامی است",
  "Invalid format": "قالب کتاب نامعتبر است",
  "Invalid PDF file": "فایل PDF نامعتبر است",
  "Cover image must be 2 MB or smaller": "حجم جلد باید حداکثر ۲ مگابایت باشد",
  "File is too large (max 50 MB)": "حجم فایل زیاد است (حداکثر ۵۰ مگابایت)",
  "Cannot remove the digital edition while digital loans are active":
    "تا زمانی که امانت دیجیتال فعال وجود دارد، نسخه‌ی دیجیتال حذف نمی‌شود",
  "Quantity is required when adding a physical edition":
    "برای افزودن نسخه‌ی چاپی، تعداد نسخه را وارد کن",
  "Quantity must be a non-negative integer":
    "تعداد باید عدد صحیح و غیرمنفی باشد",
  "Cannot delete a book with active loans":
    "کتابی که امانت فعال دارد حذف نمی‌شود",
  "Please add a book title": "عنوان کتاب را وارد کن",
  "Please add an author name": "نام نویسنده را وارد کن",
  "Please add an ISBN": "شابک را وارد کن",
  "Please select a category": "دسته‌بندی را وارد کن",
  "Pages must be at least 1": "تعداد صفحه باید حداقل ۱ باشد",

  // پروفایل

  "Current password is incorrect": "رمز عبور فعلی اشتباه است",
  "Both passwords are required": "هر دو رمز را وارد کن",
  "Please enter your name": "نام را وارد کن",
};

// پیام‌هایی که عدد یا نام فیلد داخلشان تغییر می‌کند
const PATTERNS = [
  [
    /^Cannot switch to digital-only while (\d+) physical copies are borrowed$/,
    (n) =>
      `تا وقتی ${fa(n)} نسخه‌ی چاپی در امانت است، نمی‌توان کتاب را فقط دیجیتال کرد`,
  ],
  [
    /^Cannot set quantity below currently borrowed copies \((\d+)\)$/,
    (n) => `تعداد کل نمی‌تواند کمتر از نسخه‌های در امانت (${fa(n)}) باشد`,
  ],
  [
    /^(\w+) already exists$/,
    (field) =>
      field === "isbn"
        ? "کتابی با این شابک قبلاً ثبت شده است"
        : "این مقدار قبلاً ثبت شده است",
  ],
  [
    /^Invalid file for field/,
    () => "فرمت فایل مجاز نیست (جلد: jpg یا png یا webp؛ کتاب: فقط PDF)",
  ],
];

export const errorText = (err) => {
  if (!err?.response) {
    return "ارتباط با سرور برقرار نشد. روشن بودن سرور و اتصال اینترنت را بررسی کن.";
  }
  const msg = getErrorMessage(err);
  if (MESSAGES[msg]) return MESSAGES[msg];
  for (const [re, build] of PATTERNS) {
    const m = msg.match(re);
    if (m) return build(...m.slice(1));
  }
  return msg;
};
