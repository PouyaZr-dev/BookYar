import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import "dotenv/config";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import bookRoutes from "./routes/bookRoutes.js";
import loanRoutes from "./routes/loanRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import readingRoutes from "./routes/readingRoutes.js";
import wishListRoutes from "./routes/wishListRoutes.js";
import reservationRoutes from "./routes/reservationRoutes.js";
import { notFound, errorHandler } from "./middleware/error.js";
import { UPLOADS_DIR } from "./middleware/upload.js";
import { startOverdueJob } from "./jobs/overdueJob.js";

for (const key of ["MONGO_URI", "JWT_SECRET"]) {
  if (!process.env[key]) {
    console.error(`Missing env variable: ${key}`);
    process.exit(1);
  }
}

const PORT = process.env.PORT || 5000;
const app = express();

// پشت reverse proxy (Nginx، Render و...) برای تشخیص درست IP کاربر
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

const origins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

// Middlewares
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } })); // نمایش جلد در کلاینت
app.use(
  cors({
    origin: origins,
    // pdf.js برای دریافت تکه‌تکه‌ی PDF به این هدرها نیاز دارد
    exposedHeaders: ["Content-Length", "Accept-Ranges", "Content-Range"],
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(UPLOADS_DIR));

// جلوگیری از brute-force: فقط تلاش‌های ناموفق ورود/ثبت‌نام شمرده می‌شود
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, try again later" },
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

connectDB();

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/loans", loanRoutes);
app.use("/api/users", userRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/reading", readingRoutes);
app.use("/api/wishlist", wishListRoutes);
app.use("/api/reservations", reservationRoutes);
app.get("/", (req, res) => res.send("API IS WORKING..."));

// حتماً بعد از همه‌ی route ها
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server Started on http://localhost:${PORT}`);
  startOverdueJob();
});
