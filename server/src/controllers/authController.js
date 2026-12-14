import { User } from "../models/User.js";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

const userPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
});

export const register = asyncHandler(async (req, res) => {
  const { name, password, phone } = req.body;
  const email = String(req.body.email || "")
    .toLowerCase()
    .trim();

  if (await User.findOne({ email })) {
    throw new ApiError(400, "User already exists with this email");
  }

  const user = await User.create({ name, email, password, phone });
  res
    .status(201)
    .json({
      success: true,
      token: generateToken(user._id),
      user: userPayload(user),
    });
});

export const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "")
    .toLowerCase()
    .trim();
  const { password } = req.body;

  if (!email || !password)
    throw new ApiError(400, "Please provide email and password");

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  res
    .status(200)
    .json({
      success: true,
      token: generateToken(user._id),
      user: userPayload(user),
    });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: req.user });
});
