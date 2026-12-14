import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Please add a book title"],
      trim: true,
    },
    author: {
      type: String,
      required: [true, "Please add an author name"],
      trim: true,
    },
    translator: { type: String, trim: true, default: "" },
    publisher: { type: String, trim: true, default: "" },
    language: { type: String, trim: true, default: "فارسی" },
    isbn: {
      type: String,
      required: [true, "Please add an ISBN"],
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Please select a category"],
      trim: true,
    },
    description: { type: String, trim: true },
    pages: { type: Number, min: [1, "Pages must be at least 1"] },

    // physical = فقط چاپی | digital = فقط PDF | both = هر دو
    format: {
      type: String,
      enum: ["physical", "digital", "both"],
      default: "physical",
    },

    // تعداد نسخه‌های فیزیکی (برای کتاب فقط دیجیتال صفر می‌شود)
    quantity: {
      type: Number,
      min: [0, "Quantity cannot be negative"],
      default: 1,
    },
    availableQuantity: {
      type: Number,
      min: [0, "Available quantity cannot be negative"],
      default: function () {
        return this.quantity;
      },
    },

    coverImage: { type: String, default: "no-photo.jpg" },

    // نام فایل PDF داخل server/private/pdfs. هرگز در پاسخ‌های عمومی نمی‌آید
    pdfFile: { type: String, select: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// کتاب فقط دیجیتال نسخه‌ی فیزیکی ندارد
bookSchema.pre("validate", function () {
  if (this.format === "digital") {
    this.quantity = 0;
    this.availableQuantity = 0;
  }
});

// کاربر می‌تواند این کتاب را دیجیتال بخواند؟
bookSchema.virtual("hasDigital").get(function () {
  return this.format === "digital" || this.format === "both";
});
bookSchema.virtual("hasPhysical").get(function () {
  return this.format === "physical" || this.format === "both";
});

export const Book = mongoose.model("Book", bookSchema);
