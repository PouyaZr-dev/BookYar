import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    // نام کامل کاربر
    name: {
      type: String,
      required: [true, "Please enter your name"],
      trim: true,
    },
    // ایمیل کاربر (برای ورود و ثبت‌نام)
    email: {
      type: String,
      required: [true, "Please enter your email"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    // رمز عبور در پاسخ‌های عمومی نمی‌آید
    password: {
      type: String,
      required: [true, "Please enter your password"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    // نقش کاربر (کاربر عادی یا مدیر)
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
    // شماره تلفن کاربر (اختیاری)
    phone: {
      type: String,
      default: "",
    },
    // آدرس کاربر (اختیاری)
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Book" }],
  },
  {
    timestamps: true,
  },
);

// هش کردن رمز عبور قبل از ذخیره در دیتابیس
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  //   next();
});

// متد مقایسه رمز عبور وارد شده با رمز هش شده
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export const User = mongoose.model("User", userSchema);
