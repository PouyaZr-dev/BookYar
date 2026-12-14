import mongoose from "mongoose";

const readingProgressSchema = new mongoose.Schema(
  {
    // هر کاربر برای هر کتاب فقط یک رکورد پیشرفت مطالعه داشته باشد
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
    lastPage: { type: Number, default: 1, min: 1 },
    totalPages: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

// هر کاربر برای هر کتاب فقط یک رکورد پیشرفت مطالعه داشته باشد
readingProgressSchema.index({ user: 1, book: 1 }, { unique: true });

// برای مرتب‌سازی پیشرفت‌های مطالعه بر اساس کاربر و کتاب
export const ReadingProgress = mongoose.model(
  "ReadingProgress",
  readingProgressSchema,
);
