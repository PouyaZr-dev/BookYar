import mongoose from "mongoose";
import { Reservation } from "../models/Reservation.js";
import { Book } from "../models/Book.js";
import { Loan } from "../models/Loan.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import {
  releaseCopy,
  fillQueueFromStock,
} from "../services/reservationService.js";

const MAX_RESERVATIONS = 5;
const ACTIVE_LOAN = ["borrowed", "return_requested", "overdue"];
const BOOK_FIELDS = "title author coverImage format category";

// جایگاه در صف: نفر اول = ۱. برای نوبتِ رسیده (notified) صفر.
const positionOf = async (r) => {
  if (r.status !== "waiting") return 0;
  return Reservation.countDocuments({
    book: r.book?._id ?? r.book,
    status: "waiting",
    isActive: true,
    $or: [
      { createdAt: { $lt: r.createdAt } },
      { createdAt: r.createdAt, _id: { $lte: r._id } },
    ],
  });
};

const shape = (r, position) => ({
  _id: r._id,
  status: r.status,
  position,
  expiresAt: r.expiresAt || null,
  createdAt: r.createdAt,
  book: r.book,
});

// POST /api/reservations   body: { bookId }
export const createReservation = asyncHandler(async (req, res) => {
  const { bookId } = req.body;
  if (!mongoose.isValidObjectId(bookId))
    throw new ApiError(400, "Invalid book id");

  const book = await Book.findById(bookId).select(
    "format quantity availableQuantity",
  );
  if (!book) throw new ApiError(404, "Book not found");

  if (book.format === "digital") {
    throw new ApiError(400, "Digital books do not need a reservation");
  }
  if (book.quantity === 0)
    throw new ApiError(400, "This book has no physical copies");
  if (book.availableQuantity > 0) {
    throw new ApiError(
      400,
      "This book is available now; you can borrow it directly",
    );
  }

  if (
    await Loan.exists({
      user: req.user.id,
      book: book._id,
      type: "physical",
      status: { $in: ACTIVE_LOAN },
    })
  ) {
    throw new ApiError(400, "You already have this book");
  }

  const activeCount = await Reservation.countDocuments({
    user: req.user.id,
    isActive: true,
  });
  if (activeCount >= MAX_RESERVATIONS) {
    throw new ApiError(
      400,
      `You cannot have more than ${MAX_RESERVATIONS} active reservations`,
    );
  }

  let reservation;
  try {
    reservation = await Reservation.create({
      user: req.user.id,
      book: book._id,
    });
  } catch (err) {
    if (err.code === 11000)
      throw new ApiError(
        400,
        "You already have an active reservation for this book",
      );
    throw err;
  }

  // اگر هم‌زمان با ثبت رزرو نسخه‌ای آزاد شده باشد، نوبت همین‌جا اعمال می‌شود
  await fillQueueFromStock(book._id);

  const fresh = await Reservation.findById(reservation._id).populate(
    "book",
    BOOK_FIELDS,
  );
  res
    .status(201)
    .json({
      success: true,
      reservation: shape(fresh, await positionOf(fresh)),
    });
});

// GET /api/reservations  (رزروهای فعال من)
export const getMyReservations = asyncHandler(async (req, res) => {
  const list = await Reservation.find({ user: req.user.id, isActive: true })
    .sort({ createdAt: -1 })
    .populate("book", BOOK_FIELDS);

  const items = await Promise.all(
    list.filter((r) => r.book).map(async (r) => shape(r, await positionOf(r))),
  );
  res
    .status(200)
    .json({ success: true, count: items.length, reservations: items });
});

// GET /api/reservations/book/:bookId  (برای صفحه‌ی جزئیات کتاب)
export const getBookReservation = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  if (!mongoose.isValidObjectId(bookId))
    throw new ApiError(400, "Invalid book id");

  const [mine, queueLength] = await Promise.all([
    Reservation.findOne({ user: req.user.id, book: bookId, isActive: true }),
    Reservation.countDocuments({
      book: bookId,
      status: "waiting",
      isActive: true,
    }),
  ]);

  res.status(200).json({
    success: true,
    queueLength,
    reservation: mine ? shape(mine, await positionOf(mine)) : null,
  });
});

// DELETE /api/reservations/:id  (لغو رزرو خودم)
export const cancelReservation = asyncHandler(async (req, res) => {
  // نسخه‌ی قبل از تغییر برمی‌گردد تا بدانیم نسخه‌ای نگه داشته شده بود یا نه
  const old = await Reservation.findOneAndUpdate(
    { _id: req.params.id, user: req.user.id, isActive: true },
    { status: "cancelled", isActive: false },
    { new: false },
  );

  if (!old) {
    const exists = mongoose.isValidObjectId(req.params.id)
      ? await Reservation.exists({ _id: req.params.id, user: req.user.id })
      : null;
    throw new ApiError(
      exists ? 400 : 404,
      exists ? "Reservation is no longer active" : "Reservation not found",
    );
  }

  // نوبتش رسیده بود و نسخه برایش نگه داشته شده بود → به نفر بعدی یا موجودی
  if (old.status === "notified") await releaseCopy(old.book);

  res.status(200).json({ success: true, message: "Reservation cancelled" });
});
