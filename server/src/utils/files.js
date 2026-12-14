import fs from "fs";
import path from "path";
import { UPLOADS_DIR, PDF_DIR } from "../middleware/upload.js";

// پاک کردن فایل با مسیر مطلق، بدون خطا در صورت عدم وجود فایل
const safeUnlink = (p) => fs.promises.unlink(p).catch(() => {});

// coverImage مثل "/uploads/abc.jpg" ذخیره شده؛ مقدار پیش‌فرض no-photo.jpg پاک نمی‌شود
export const deleteCover = (coverPath) => {
  if (!coverPath || !coverPath.startsWith("/uploads/")) return;
  return safeUnlink(path.join(UPLOADS_DIR, path.basename(coverPath)));
};

// pdfFile مثل "abc.pdf" ذخیره شده؛ مقدار پیش‌فرض null پاک نمی‌شود
export const deletePdf = (name) => {
  if (!name) return;
  return safeUnlink(path.join(PDF_DIR, path.basename(name)));
};
