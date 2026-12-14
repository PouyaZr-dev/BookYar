import mongoose from "mongoose";
import { Loan } from "../models/Loan.js";
import { Book } from "../models/Book.js";
import { User } from "../models/User.js";
import { Reservation } from "../models/Reservation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { releaseCopy } from "../services/reservationService.js";
import { ReadingProgress } from "../models/ReadingProgress.js";

const DAY = 24 * 60 * 60 * 1000;
const LOAN_DAYS = 14;
const RENEW_DAYS = 7;
const MAX_RENEWALS = 1;
const MAX_ACTIVE_LOANS = 5;

const ACTIVE = ["borrowed", "return_requested", "overdue"];
const LOAN_STATUSES = ["borrowed", "return_requested", "returned", "overdue"];
const TYPES = ["physical", "digital"];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// "borrowed,overdue" → ["borrowed","overdue"] (فقط مقادیر معتبر)
const parseStatuses = (value) => {
  if (typeof value !== "string") return null;
  const list = value
    .split(",")
    .map((s) => s.trim())
    .filter((s) => LOAN_STATUSES.includes(s));
  return list.length ? list : null;
};

// ---------------------------------------------------------------
// POST /api/loans   body: { bookId, type? }
// ---------------------------------------------------------------
export const borrowBook = asyncHandler(async (req, res) => {
  const { bookId } = req.body;
  if (!mongoose.isValidObjectId(bookId))
    throw new ApiError(400, "Invalid book id");

  // بررسی وجود کتاب
  const book = await Book.findById(bookId);
  if (!book) throw new ApiError(404, "Book not found");

  // تعیین نوع امانت
  let type = req.body.type;
  if (book.format === "both") {
    if (!TYPES.includes(type)) {
      throw new ApiError(400, "Loan type is required (physical or digital)");
    }
  } else {
    if (type && type !== book.format) {
      throw new ApiError(400, `This book is only available as ${book.format}`);
    }
    type = book.format;
  }

  // بررسی محدودیت‌های امانت فعال
  const mine = { user: req.user.id, status: { $in: ACTIVE } };
  if ((await Loan.countDocuments(mine)) >= MAX_ACTIVE_LOANS) {
    throw new ApiError(
      400,
      `You cannot have more than ${MAX_ACTIVE_LOANS} active loans`,
    );
  }
  if (await Loan.exists({ ...mine, book: book._id, type })) {
    throw new ApiError(400, "You already have an active loan for this book");
  }

  // ----- نسخه‌ی فیزیکی: یا نسخه‌ی نگه‌داشته‌شده‌ی رزرو، یا کم کردن اتمیک موجودی -----
  let reservation = null;
  if (type === "physical") {
    reservation = await Reservation.findOneAndUpdate(
      {
        user: req.user.id,
        book: book._id,
        status: "notified",
        isActive: true,
        expiresAt: { $gt: new Date() },
      },
      { status: "fulfilled", isActive: false },
      { new: true },
    );

    if (!reservation) {
      const updated = await Book.findOneAndUpdate(
        { _id: book._id, availableQuantity: { $gt: 0 } },
        { $inc: { availableQuantity: -1 } },
      );
      if (!updated)
        throw new ApiError(400, "No physical copy is available right now");
    }
  }

  // ایجاد رکورد امانت
  try {
    const loan = await Loan.create({
      user: req.user.id,
      book: book._id,
      type,
      dueDate: new Date(Date.now() + LOAN_DAYS * DAY),
    });

    // اگر کاربر در صف انتظار همین کتاب بود، رزرو تمام می‌شود
    if (type === "physical" && !reservation) {
      await Reservation.updateMany(
        { user: req.user.id, book: book._id, isActive: true },
        { status: "fulfilled", isActive: false },
      );
    }

    await loan.populate("book", "title author coverImage format");
    res.status(201).json({ success: true, loan });
  } catch (err) {
    // rollback
    if (type === "physical") {
      if (reservation) {
        await Reservation.updateOne(
          { _id: reservation._id },
          { status: "notified", isActive: true },
        );
      } else {
        await Book.updateOne(
          { _id: book._id },
          { $inc: { availableQuantity: 1 } },
        );
      }
    }
    throw err;
  }
});

// ---------------------------------------------------------------
// GET /api/loans/my-loans?status=borrowed,overdue&type=digital
// ---------------------------------------------------------------
export const getMyLoans = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  const statuses = parseStatuses(req.query.status);
  if (statuses) filter.status = { $in: statuses };
  if (TYPES.includes(req.query.type)) filter.type = req.query.type;

  const loans = await Loan.find(filter)
    .sort({ createdAt: -1 })
    .populate("book", "title author isbn coverImage format pages category");

  // پیشرفت مطالعه برای امانت‌های دیجیتال
  const digitalBookIds = loans
    .filter((l) => l.type === "digital" && l.book)
    .map((l) => l.book._id);
  const progresses = digitalBookIds.length
    ? await ReadingProgress.find({
        user: req.user.id,
        book: { $in: digitalBookIds },
      })
    : [];
  const map = new Map(progresses.map((p) => [String(p.book), p]));

  const result = loans.map((l) => {
    const obj = l.toObject();
    if (l.type === "digital" && l.book) {
      const p = map.get(String(l.book._id));
      const total = p?.totalPages || l.book.pages || 0;
      const last = p?.lastPage || 1;
      obj.progress = {
        lastPage: last,
        totalPages: total,
        percent:
          p && total > 0 ? Math.min(100, Math.round((last / total) * 100)) : 0,
      };
    }
    return obj;
  });

  res.status(200).json({ success: true, count: result.length, loans: result });
});

// ---------------------------------------------------------------
// GET /api/loans?status=&type=&search=&page=&limit=   (ادمین)
// ---------------------------------------------------------------
export const getAllLoans = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

  const filter = {};
  const statuses = parseStatuses(req.query.status);
  if (statuses) filter.status = { $in: statuses };
  if (TYPES.includes(req.query.type)) filter.type = req.query.type;

  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    const [users, books] = await Promise.all([
      User.find({ $or: [{ name: rx }, { email: rx }] }).select("_id"),
      Book.find({ $or: [{ title: rx }, { author: rx }] }).select("_id"),
    ]);
    filter.$or = [
      { user: { $in: users.map((u) => u._id) } },
      { book: { $in: books.map((b) => b._id) } },
    ];
  }

  // برای تب «درخواست بازگشت» تعداد رکوردهای با وضعیت return_requested را جداگانه می‌شماریم
  const [loans, total, pendingReturns] = await Promise.all([
    Loan.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("user", "name email")
      .populate("book", "title author isbn coverImage format"),
    Loan.countDocuments(filter),
    Loan.countDocuments({ status: "return_requested" }), // برای نشان روی تب «درخواست بازگشت»
  ]);

  // اگر صفحه‌ی درخواست‌شده خالی است، صفحه‌ی آخر را برمی‌گردانیم
  res.status(200).json({
    success: true,
    count: loans.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    pendingReturns,
    loans,
  });
});

// ---------------------------------------------------------------
// PUT /api/loans/:id/request-return   (کاربر، فقط امانت فیزیکی خودش)
// ---------------------------------------------------------------
export const requestReturn = asyncHandler(async (req, res) => {
  const loan = await Loan.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user.id,
      type: "physical",
      status: { $in: ["borrowed", "overdue"] },
    },
    { status: "return_requested", returnRequestedAt: new Date() },
    { new: true },
  );

  // اگر رکورد پیدا نشد، بررسی می‌کنیم که آیا اصلاً وجود دارد یا وضعیتش مناسب نیست
  if (!loan) {
    const existing = await Loan.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).select("type status");
    if (!existing) throw new ApiError(404, "Loan record not found");
    if (existing.type === "digital") {
      throw new ApiError(
        400,
        "Digital loans end automatically on the due date",
      );
    }
    if (existing.status === "return_requested") {
      throw new ApiError(400, "Return has already been requested");
    }
    throw new ApiError(400, "This loan is already returned");
  }

  res
    .status(200)
    .json({ success: true, message: "Return request submitted", loan });
});

// ---------------------------------------------------------------
// PUT /api/loans/:id/return   (ادمین: تأیید بازگشت)
// ---------------------------------------------------------------
export const approveReturn = asyncHandler(async (req, res) => {
  // تغییر وضعیت اتمیک: فقط یک درخواست می‌تواند موفق شود
  const loan = await Loan.findOneAndUpdate(
    { _id: req.params.id, status: { $in: ACTIVE } },
    { status: "returned", returnDate: new Date() },
    { new: true },
  );

  if (!loan) {
    const exists = await Loan.exists({ _id: req.params.id });
    throw new ApiError(
      exists ? 400 : 404,
      exists ? "Book is already returned" : "Loan record not found",
    );
  }

  // امانت دیجیتال نسخه‌ی فیزیکی اشغال نکرده است
  if (loan.type === "physical") await releaseCopy(loan.book);

  res
    .status(200)
    .json({ success: true, message: "Book returned successfully", loan });
});

// ---------------------------------------------------------------
// PUT /api/loans/:id/renew   (کاربر؛ یک‌بار، ۷ روز)
// ---------------------------------------------------------------
export const renewLoan = asyncHandler(async (req, res) => {
  const loan = await Loan.findOne({ _id: req.params.id, user: req.user.id });
  if (!loan) throw new ApiError(404, "Loan record not found");

  if (loan.status !== "borrowed")
    throw new ApiError(400, "Only active loans can be renewed");
  if (loan.renewCount >= MAX_RENEWALS) {
    throw new ApiError(400, "This loan has already been renewed once");
  }

  const now = new Date();
  if (loan.type === "physical") {
    if (loan.dueDate <= now) {
      throw new ApiError(
        400,
        "Overdue loans cannot be renewed. Please return the book",
      );
    }
    if (await Reservation.exists({ book: loan.book, isActive: true })) {
      throw new ApiError(400, "This book is reserved by another member");
    }
  }

  // دیجیتال بعد از سررسید (تا قبل از انقضای کرون‌جاب) از «الان» تمدید می‌شود
  const base = loan.dueDate > now ? loan.dueDate : now;
  const newDue = new Date(base.getTime() + RENEW_DAYS * DAY);

  // شرط روی مقادیر قبلی یعنی دو تمدید هم‌زمان فقط یکی موفق می‌شود
  const updated = await Loan.findOneAndUpdate(
    {
      _id: loan._id,
      status: "borrowed",
      renewCount: loan.renewCount,
      dueDate: loan.dueDate,
    },
    { $inc: { renewCount: 1 }, $set: { dueDate: newDue } },
    { new: true },
  );
  if (!updated) throw new ApiError(409, "Loan was modified, please try again");

  res
    .status(200)
    .json({ success: true, message: "Loan renewed", loan: updated });
});
