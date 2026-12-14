import mongoose from "mongoose";
import { Book } from "../models/Book.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const checkId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid book id");
};

// GET /api/wishlist  (جدیدترین اول)
export const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate({
    path: "wishlist",
    select:
      "title author category coverImage format quantity availableQuantity pages",
  });
  const books = (user.wishlist || []).filter(Boolean).reverse();
  res.status(200).json({ success: true, count: books.length, books });
});

// GET /api/wishlist/ids  (برای نمایش قلب در لیست‌ها)
export const getWishlistIds = asyncHandler(async (req, res) => {
  const ids = (req.user.wishlist || []).map(String);
  res.status(200).json({ success: true, ids });
});

// POST /api/wishlist/:bookId
export const addToWishlist = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  checkId(bookId);
  if (!(await Book.exists({ _id: bookId })))
    throw new ApiError(404, "Book not found");

  await User.updateOne(
    { _id: req.user.id },
    { $addToSet: { wishlist: bookId } },
  );
  res.status(200).json({ success: true, inWishlist: true });
});

// DELETE /api/wishlist/:bookId
export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  checkId(bookId);

  await User.updateOne({ _id: req.user.id }, { $pull: { wishlist: bookId } });
  res.status(200).json({ success: true, inWishlist: false });
});
