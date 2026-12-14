import { Book } from "../models/Book.js";
import { Loan } from "../models/Loan.js";
import { User } from "../models/User.js";
import { Reservation } from "../models/Reservation.js";
import { ReadingProgress } from "../models/ReadingProgress.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { removeUploadedFiles } from "../middleware/upload.js";
import { deleteCover, deletePdf } from "../utils/files.js";
import { fillQueueFromStock } from "../services/reservationService.js";

const FORMATS = ["physical", "digital", "both"];
const ACTIVE = ["borrowed", "return_requested", "overdue"];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// نام فایل PDF هرگز نباید به کلاینت برود
const publicBook = (book) => {
  const obj = book.toObject();
  delete obj.pdfFile;
  return obj;
};

// GET /api/books?keyword=&category=&available=true&page=1&limit=12
// GET /api/books?keyword=&category=&format=&available=true&page=1&limit=12
// format=physical → کتاب‌های دارای نسخه‌ی چاپی (physical و both)
// format=digital  → کتاب‌های دارای نسخه‌ی دیجیتال (digital و both)
// format=both     → فقط کتاب‌هایی که هر دو نسخه را دارند
export const getBooks = asyncHandler(async (req, res) => {
  const { keyword, category, available, format } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 100);

  const query = {};
  const and = [];

  if (typeof keyword === "string" && keyword.trim()) {
    const rx = new RegExp(escapeRegex(keyword.trim()), "i");
    and.push({ $or: [{ title: rx }, { author: rx }, { isbn: rx }] });
  }
  if (typeof category === "string" && category.trim()) {
    query.category = category.trim();
  }
  if (FORMATS.includes(format)) {
    query.format = format === "both" ? "both" : { $in: [format, "both"] };
  }

  // «موجود» یعنی حداقل یک نسخه‌ی قابل امانت وجود دارد (نسخه‌ی دیجیتال همیشه موجود است)
  if (available === "true") {
    if (format === "physical") {
      and.push({ availableQuantity: { $gt: 0 } });
    } else if (format !== "digital") {
      and.push({
        $or: [
          { format: { $in: ["digital", "both"] } },
          { availableQuantity: { $gt: 0 } },
        ],
      });
    }
  }
  if (and.length) query.$and = and;

  const [books, total] = await Promise.all([
    Book.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Book.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: books.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    books,
  });
});

export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Book.distinct("category");
  res.status(200).json({ success: true, categories: categories.sort() });
});

export const getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) throw new ApiError(404, "Book not found");
  res.status(200).json({ success: true, book });
});

export const createBook = asyncHandler(async (req, res) => {
  try {
    const {
      title,
      author,
      translator,
      publisher,
      language,
      isbn,
      category,
      quantity,
      pages,
      description,
    } = req.body;
    const format = req.body.format || "physical";
    if (!FORMATS.includes(format)) throw new ApiError(400, "Invalid format");

    const cover = req.files?.coverImage?.[0];
    const pdf = req.files?.pdfFile?.[0];

    if (format !== "physical" && !pdf) {
      throw new ApiError(400, "PDF file is required for digital books");
    }
    if (format === "physical" && pdf) await deletePdf(pdf.filename); // لازم نیست

    const book = await Book.create({
      title,
      author,
      translator,
      publisher,
      language,
      isbn,
      category,
      quantity,
      pages,
      description,
      format,
      pdfFile: format === "physical" ? undefined : pdf?.filename,
      coverImage: cover ? `/uploads/${cover.filename}` : req.body.coverImage,
    });

    res.status(201).json({ success: true, book: publicBook(book) });
  } catch (err) {
    removeUploadedFiles(req);
    throw err;
  }
});

export const updateBook = asyncHandler(async (req, res) => {
  try {
    const cover = req.files?.coverImage?.[0];
    const pdf = req.files?.pdfFile?.[0];

    const book = await Book.findById(req.params.id).select("+pdfFile");
    if (!book) throw new ApiError(404, "Book not found");
    const preAvailable = book.availableQuantity;

    for (const f of [
      "title",
      "author",
      "translator",
      "publisher",
      "language",
      "isbn",
      "category",
      "description",
      "pages",
    ]) {
      if (req.body[f] !== undefined) book[f] = req.body[f];
    }

    // ----- قالب و تعداد نسخه‌ها -----
    const newFormat = req.body.format ?? book.format;
    if (!FORMATS.includes(newFormat)) throw new ApiError(400, "Invalid format");

    if (newFormat === "physical" && book.format !== "physical") {
      const digitalActive = await Loan.exists({
        book: book._id,
        type: "digital",
        status: { $in: ACTIVE },
      });
      if (digitalActive) {
        throw new ApiError(
          400,
          "Cannot remove the digital edition while digital loans are active",
        );
      }
    }
    if (
      book.format === "digital" &&
      newFormat !== "digital" &&
      req.body.quantity === undefined
    ) {
      throw new ApiError(
        400,
        "Quantity is required when adding a physical edition",
      );
    }

    const borrowed = book.quantity - book.availableQuantity;
    let newQty =
      req.body.quantity !== undefined
        ? Number(req.body.quantity)
        : book.quantity;

    if (newFormat === "digital") {
      if (borrowed > 0) {
        throw new ApiError(
          400,
          `Cannot switch to digital-only while ${borrowed} physical copies are borrowed`,
        );
      }
      newQty = 0;
    } else {
      if (!Number.isInteger(newQty) || newQty < 0) {
        throw new ApiError(400, "Quantity must be a non-negative integer");
      }
      if (newQty < borrowed) {
        throw new ApiError(
          400,
          `Cannot set quantity below currently borrowed copies (${borrowed})`,
        );
      }
    }
    book.format = newFormat;
    book.quantity = newQty;
    book.availableQuantity = newQty - borrowed;

    // ----- فایل PDF -----
    const oldPdf = book.pdfFile;
    let pdfToDelete;
    if (newFormat === "physical") {
      if (pdf) await deletePdf(pdf.filename);
      pdfToDelete = oldPdf;
      book.pdfFile = undefined;
    } else if (pdf) {
      pdfToDelete = oldPdf;
      book.pdfFile = pdf.filename;
    } else if (!oldPdf) {
      throw new ApiError(400, "PDF file is required for digital books");
    }

    // ----- عکس جلد -----
    let coverToDelete;
    if (cover) {
      coverToDelete = book.coverImage;
      book.coverImage = `/uploads/${cover.filename}`;
    } else if (req.body.coverImage !== undefined) {
      book.coverImage = req.body.coverImage;
    }
    await book.save();

    // فایل‌های قدیمی فقط بعد از ذخیره‌ی موفق پاک می‌شوند
    await deleteCover(coverToDelete);
    await deletePdf(pdfToDelete);

    // موجودی بیشتر شد و کسی در صف رزرو است → نوبت اعمال شود
    let result = book;
    if (book.availableQuantity > preAvailable) {
      await fillQueueFromStock(book._id);
      result = await Book.findById(book._id); // موجودی به‌روز
    }
    res.status(200).json({ success: true, book: publicBook(result) });
  } catch (err) {
    removeUploadedFiles(req);
    throw err;
  }
});

export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).select("+pdfFile");
  if (!book) throw new ApiError(404, "Book not found");

  if (await Loan.exists({ book: book._id, status: { $in: ACTIVE } })) {
    throw new ApiError(400, "Cannot delete a book with active loans");
  }

  await book.deleteOne();

  // پاکسازی داده‌های وابسته و فایل‌ها
  await Promise.all([
    ReadingProgress.deleteMany({ book: book._id }),
    Reservation.deleteMany({ book: book._id }),
    User.updateMany({ wishlist: book._id }, { $pull: { wishlist: book._id } }),
    deleteCover(book.coverImage),
    deletePdf(book.pdfFile),
  ]);

  res.status(200).json({ success: true, message: "Book removed successfully" });
});
