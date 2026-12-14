import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import { ApiError } from "../utils/ApiError.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, "../..");

// مسیرهای پوشه‌های آپلود و PDF خصوصی
export const UPLOADS_DIR = path.join(SERVER_ROOT, "uploads");
export const PDF_DIR = path.join(SERVER_ROOT, "private", "pdfs");
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(PDF_DIR, { recursive: true });

// حداکثر اندازه فایل‌ها
const COVER_MAX = 2 * 1024 * 1024; // ۲ مگابایت
const PDF_MAX = 50 * 1024 * 1024; // ۵۰ مگابایت

// تنظیمات Multer برای ذخیره‌سازی فایل‌ها
const storage = multer.diskStorage({
  destination: (req, file, cb) =>
    cb(null, file.fieldname === "pdfFile" ? PDF_DIR : UPLOADS_DIR),
  filename: (req, file, cb) => {
    const ext =
      file.fieldname === "pdfFile"
        ? ".pdf"
        : path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomUUID() + ext);
  },
});

// فیلتر فایل‌ها بر اساس نوع MIME و نام فیلد
const fileFilter = (req, file, cb) => {
  if (
    file.fieldname === "coverImage" &&
    /^image\/(jpeg|png|webp)$/.test(file.mimetype)
  ) {
    return cb(null, true);
  }
  if (file.fieldname === "pdfFile" && file.mimetype === "application/pdf") {
    return cb(null, true);
  }
  cb(
    new ApiError(
      400,
      `Invalid file for field "${file.fieldname}" (cover: jpg/png/webp, pdf: PDF only)`,
    ),
  );
};

// سقف کلی ۵۰ مگابایت است؛ سقف ۲ مگابایت جلد در validateUploads چک می‌شود
const upload = multer({ storage, fileFilter, limits: { fileSize: PDF_MAX } });

export const bookUploads = upload.fields([
  { name: "coverImage", maxCount: 1 },
  { name: "pdfFile", maxCount: 1 },
]);

// فایل‌های آپلودشده‌ی همین درخواست را پاک می‌کند (وقتی درخواست شکست خورد)
export const removeUploadedFiles = (req) => {
  const all = Object.values(req.files || {}).flat();
  for (const f of all) fs.promises.unlink(f.path).catch(() => {});
};

// بررسی صحت فایل‌های آپلودشده (جلد و PDF) و پاک کردن آن‌ها در صورت خطا
export const validateUploads = (req, res, next) => {
  try {
    const cover = req.files?.coverImage?.[0];
    const pdf = req.files?.pdfFile?.[0];

    if (cover && cover.size > COVER_MAX) {
      throw new ApiError(400, "Cover image must be 2 MB or smaller");
    }
    if (pdf) {
      // امضای فایل باید %PDF- باشد (فقط به mimetype اعتماد نمی‌کنیم)
      const fd = fs.openSync(pdf.path, "r");
      const buf = Buffer.alloc(5);
      fs.readSync(fd, buf, 0, 5, 0);
      fs.closeSync(fd);
      if (buf.toString() !== "%PDF-")
        throw new ApiError(400, "Invalid PDF file");
    }
    next();
  } catch (err) {
    removeUploadedFiles(req);
    next(err);
  }
};
