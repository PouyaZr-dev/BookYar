import express from "express";
import {
  getUsers,
  updateUserRole,
  deleteUser,
  updateProfile,
  changePassword,
} from "../controllers/userController.js";
import { protect, admin } from "../middleware/auth.js";

const router = express.Router();

// کاربر جاری: ویرایش پروفایل و تغییر رمز
router.put("/profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);

// ادمین: مدیریت کاربران
router.get("/", protect, admin, getUsers);
router.put("/:id/role", protect, admin, updateUserRole);
router.delete("/:id", protect, admin, deleteUser);

export default router;
