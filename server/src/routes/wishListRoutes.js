import express from "express";
import {
  getWishlist,
  getWishlistIds,
  addToWishlist,
  removeFromWishlist,
} from "../controllers/wishlistController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);
router.get("/", getWishlist);
router.get("/ids", getWishlistIds);
router.post("/:bookId", addToWishlist);
router.delete("/:bookId", removeFromWishlist);

export default router;
