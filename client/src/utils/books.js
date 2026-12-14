// فرمت های کتاب
export const FORMAT_LABELS = {
  physical: "چاپی",
  digital: "دیجیتال",
  both: "چاپی و دیجیتال",
};

// بررسی اینکه آیا کتاب نسخه‌ی چاپی دارد یا خیر
export const hasPhysical = (book) => book.format !== "digital";
export const hasDigital = (book) => book.format !== "physical";
