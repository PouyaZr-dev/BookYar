import express from "express";
import {
  createReservation,
  getMyReservations,
  getBookReservation,
  cancelReservation,
} from "../controllers/reservationController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);
router.post("/", createReservation);
router.get("/", getMyReservations);
router.get("/book/:bookId", getBookReservation);
router.delete("/:id", cancelReservation);

export default router;
