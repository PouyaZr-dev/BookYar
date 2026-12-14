import mongoose from "mongoose";
import { Book } from "../models/Book.js";
import { Loan } from "../models/Loan.js";
import { ReadingProgress } from "../models/ReadingProgress.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const DAY = 24 * 60 * 60 * 1000; // one day in milliseconds

const percentOf = (last, total) =>
  total > 0 ? Math.min(100, Math.round((last / total) * 100)) : 0;

const daysLeftOf = (due) =>
  Math.max(0, Math.ceil((new Date(due) - Date.now()) / DAY));

// PUT /api/reading/:bookId   body: { lastPage, totalPages? }
export const saveProgress = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  if (!mongoose.isValidObjectId(bookId))
    throw new ApiError(400, "Invalid book id");

  const lastPage = Number(req.body.lastPage);
  if (!Number.isInteger(lastPage) || lastPage < 1) {
    throw new ApiError(400, "lastPage must be a positive integer");
  }

  const book = await Book.findById(bookId).select("pages format");
  if (!book) throw new ApiError(404, "Book not found");

  if (req.user.role !== "admin") {
    const hasAccess = await Loan.exists({
      user: req.user.id,
      book: book._id,
      type: "digital",
      status: { $in: ["borrowed", "overdue"] },
      dueDate: { $gt: new Date() },
    });
    if (!hasAccess)
      throw new ApiError(403, "You need an active digital loan for this book");
  }

  const totalPages =
    req.body.totalPages !== undefined
      ? Number(req.body.totalPages)
      : book.pages || 0;
  if (!Number.isInteger(totalPages) || totalPages < 0) {
    throw new ApiError(400, "totalPages must be a non-negative integer");
  }
  if (totalPages > 0 && lastPage > totalPages) {
    throw new ApiError(400, "lastPage cannot be greater than totalPages");
  }

  const filter = { user: req.user.id, book: book._id };
  const update = { $set: { lastPage, totalPages } };

  let progress;
  try {
    progress = await ReadingProgress.findOneAndUpdate(filter, update, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
  } catch (err) {
    // دو درخواست هم‌زمان برای ساخت اولین رکورد: دومی فقط آپدیت می‌کند
    if (err.code !== 11000) throw err;
    progress = await ReadingProgress.findOneAndUpdate(filter, update, {
      new: true,
    });
  }

  res.status(200).json({
    success: true,
    progress: {
      lastPage: progress.lastPage,
      totalPages: progress.totalPages,
      percent: percentOf(progress.lastPage, progress.totalPages),
    },
  });
});

// GET /api/reading/:bookId  → برای ادامه از آخرین صفحه
export const getProgress = asyncHandler(async (req, res) => {
  const { bookId } = req.params;
  if (!mongoose.isValidObjectId(bookId))
    throw new ApiError(400, "Invalid book id");

  const book = await Book.findById(bookId).select("pages");
  if (!book) throw new ApiError(404, "Book not found");

  const p = await ReadingProgress.findOne({
    user: req.user.id,
    book: book._id,
  });
  const lastPage = p?.lastPage || 1;
  const totalPages = p?.totalPages || book.pages || 0;

  res.status(200).json({
    success: true,
    progress: {
      lastPage,
      totalPages,
      percent: p ? percentOf(lastPage, totalPages) : 0,
    },
  });
});

// GET /api/reading  → لیست «ادامه‌ی مطالعه»
export const getContinueReading = asyncHandler(async (req, res) => {
  const loans = await Loan.find({
    user: req.user.id,
    type: "digital",
    status: { $in: ["borrowed", "overdue"] },
    dueDate: { $gt: new Date() },
  }).populate("book", "title author coverImage category pages format");

  const valid = loans.filter((l) => l.book); // کتاب حذف‌شده null می‌شود
  const progresses = valid.length
    ? await ReadingProgress.find({
        user: req.user.id,
        book: { $in: valid.map((l) => l.book._id) },
      })
    : [];
  const map = new Map(progresses.map((p) => [String(p.book), p]));

  const items = valid
    .map((l) => {
      const p = map.get(String(l.book._id));
      const lastPage = p?.lastPage || 1;
      const totalPages = p?.totalPages || l.book.pages || 0;
      return {
        loanId: l._id,
        book: l.book,
        dueDate: l.dueDate,
        daysLeft: daysLeftOf(l.dueDate),
        lastPage,
        totalPages,
        percent: p ? percentOf(lastPage, totalPages) : 0,
        lastReadAt: p?.updatedAt || null,
        sortKey: new Date(p?.updatedAt || l.issueDate).getTime(),
      };
    })
    .sort((a, b) => b.sortKey - a.sortKey)
    .map(({ sortKey, ...rest }) => rest);

  res.status(200).json({ success: true, count: items.length, items });
});
