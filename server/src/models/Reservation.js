import mongoose from "mongoose";

const reservationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },

    // waiting = در صف | notified = نوبتش رسیده | fulfilled = امانت گرفت | cancelled = لغو یا منقضی
    status: {
      type: String,
      enum: ["waiting", "notified", "fulfilled", "cancelled"],
      default: "waiting",
    },
    // وضعیت فعال بودن رزرو
    isActive: { type: Boolean, default: true }, // waiting یا notified
    notifiedAt: { type: Date },
    expiresAt: { type: Date }, // مهلت دریافت بعد از notified (۴۸ ساعت)
  },
  { timestamps: true },
);

// هر کاربر برای هر کتاب فقط یک رزرو فعال داشته باشد
reservationSchema.index(
  { user: 1, book: 1 },
  { unique: true, partialFilterExpression: { isActive: true } },
);
// برای مرتب‌سازی رزروها بر اساس کتاب، وضعیت فعال بودن و زمان ایجاد
reservationSchema.index({ book: 1, isActive: 1, createdAt: 1 });

export const Reservation = mongoose.model("Reservation", reservationSchema);
