import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

//  Protect routes
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiError(401, "Not authorized, no token");
  }

  // Verify token
  const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select("-password");
  if (!user) throw new ApiError(401, "User no longer exists");

  req.user = user;
  next();
});

// @desc    Admin middleware
export const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") return next();
  res
    .status(403)
    .json({ success: false, message: "Not authorized as an admin" });
};
