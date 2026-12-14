import express from "express";
import {
  getBooks,
  getCategories,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} from "../controllers/bookController.js";
import { readBook } from "../controllers/readerController.js";
import { protect, admin } from "../middleware/auth.js";
import { bookUploads, validateUploads } from "../middleware/upload.js";

const router = express.Router();

// GET /api/books
router.get("/", getBooks);
router.get("/categories", getCategories); // قبل از "/:id"
router.get("/:id/read", protect, readBook);
router.get("/:id", getBookById);

// POST, PUT, DELETE فقط برای ادمین‌ها
router.post("/", protect, admin, bookUploads, validateUploads, createBook);
router.put("/:id", protect, admin, bookUploads, validateUploads, updateBook);
router.delete("/:id", protect, admin, deleteBook);

export default router;
