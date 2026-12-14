import { Book } from "../models/Book.js";
import { Loan } from "../models/Loan.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { PDF_DIR } from "../middleware/upload.js";

// GET /api/books/:id/read
export const readBook = asyncHandler(async (req, res, next) => {
  const book = await Book.findById(req.params.id).select("+pdfFile");
  if (!book) throw new ApiError(404, "Book not found");
  if (!book.pdfFile)
    throw new ApiError(404, "This book has no digital edition");

  // کاربر ادمین می‌تواند هر کتاب دیجیتال را بخواند، اما کاربر عادی فقط در صورت داشتن وام فعال دیجیتال می‌تواند بخواند
  if (req.user.role !== "admin") {
    const hasAccess = await Loan.exists({
      user: req.user.id,
      book: book._id,
      type: "digital",
      status: { $in: ["borrowed", "overdue"] },
      dueDate: { $gt: new Date() },
    });
    if (!hasAccess) {
      throw new ApiError(
        403,
        "You need an active digital loan to read this book",
      );
    }
  }
  // تنظیم هدرهای پاسخ برای جلوگیری از کش شدن و نمایش inline فایل PDF
  res.set({
    "Cache-Control": "private, no-store",
    "Content-Disposition": "inline",
    "X-Content-Type-Options": "nosniff",
  });

  //   ارسال فایل PDF به کاربر با استفاده از مسیر خصوصی PDF_DIR
  res.sendFile(book.pdfFile, { root: PDF_DIR }, (err) => {
    if (!err || res.headersSent) return;
    next(err.code === "ENOENT" ? new ApiError(404, "File not found") : err);
  });
});
