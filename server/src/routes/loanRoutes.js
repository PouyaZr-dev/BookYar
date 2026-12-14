import express from "express";
import {
  borrowBook,
  getMyLoans,
  getAllLoans,
  requestReturn,
  approveReturn,
  renewLoan,
} from "../controllers/loanController.js";
import { protect, admin } from "../middleware/auth.js";

const router = express.Router();

router.post("/", protect, borrowBook);
router.get("/my-loans", protect, getMyLoans);
router.get("/", protect, admin, getAllLoans);
router.put("/:id/request-return", protect, requestReturn);
router.put("/:id/renew", protect, renewLoan);
router.put("/:id/return", protect, admin, approveReturn);

export default router;
