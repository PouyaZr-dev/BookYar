import express from "express";
import { getDashboardStats } from "../controllers/statsController.js";
import { protect, admin } from "../middleware/auth.js";

// ادمین: دریافت آمار داشبورد
const router = express.Router();
router.get("/dashboard", protect, admin, getDashboardStats);
export default router;
