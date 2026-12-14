import { User } from "../models/User.js";
import { Loan } from "../models/Loan.js";
import { Reservation } from "../models/Reservation.js";
import { ReadingProgress } from "../models/ReadingProgress.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { releaseCopy } from "../services/reservationService.js";

// ادمین: لیست کاربران
export const getUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select("-wishlist").sort({ createdAt: -1 });
  res.status(200).json({ success: true, count: users.length, users });
});

// ادمین: تغییر نقش
export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  if (!["user", "admin"].includes(role))
    throw new ApiError(400, "Invalid role");
  if (req.params.id === req.user.id)
    throw new ApiError(400, "You cannot change your own role");

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true },
  );
  if (!user) throw new ApiError(404, "User not found");
  res.status(200).json({ success: true, user });
});

// ادمین: حذف کاربر
export const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id)
    throw new ApiError(400, "You cannot delete yourself");

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found");

  // بررسی اینکه آیا کاربر امانت فعال دارد یا خیر
  if (
    await Loan.exists({
      user: user._id,
      status: { $in: ["borrowed", "return_requested", "overdue"] },
    })
  ) {
    throw new ApiError(400, "User has active loans");
  }

  // رزروهای فعال را لغو می‌کنیم؛ اگر نسخه‌ای برای کاربر نگه داشته شده بود، آزاد می‌شود
  const active = await Reservation.find({ user: user._id, isActive: true });
  for (const r of active) {
    const claimed = await Reservation.findOneAndUpdate(
      { _id: r._id, isActive: true },
      { status: "cancelled", isActive: false },
    );
    if (claimed?.status === "notified") await releaseCopy(claimed.book);
  }

  await user.deleteOne();

  // پاکسازی داده‌های وابسته
  await Promise.all([
    Reservation.deleteMany({ user: user._id }),
    ReadingProgress.deleteMany({ user: user._id }),
  ]);

  res.status(200).json({ success: true, message: "User removed successfully" });
});

// کاربر جاری: ویرایش پروفایل
export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.phone !== undefined) user.phone = req.body.phone;
  await user.save();
  res.status(200).json({ success: true, user });
});

// کاربر جاری: تغییر رمز
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword)
    throw new ApiError(400, "Both passwords are required");

  const user = await User.findById(req.user.id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, "Current password is incorrect");
  }
  user.password = newPassword; // هش در pre-save انجام می‌شود
  await user.save();
  res
    .status(200)
    .json({ success: true, message: "Password updated successfully" });
});
