import express from "express";
import {
  saveProgress,
  getProgress,
  getContinueReading,
} from "../controllers/readingController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);
router.get("/", getContinueReading);
router.get("/:bookId", getProgress);
router.put("/:bookId", saveProgress);

export default router;
