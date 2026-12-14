import { Book } from "../models/Book.js";
import { Loan } from "../models/Loan.js";
import { User } from "../models/User.js";
import { Reservation } from "../models/Reservation.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const MONTHS = 6;

// ادمین: آمار داشبورد
export const getDashboardStats = asyncHandler(async (req, res) => {
  const now = new Date();
  // ابتدای ماه، ۵ ماه قبل (UTC، هماهنگ با $year/$month در MongoDB)
  const since = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (MONTHS - 1), 1),
  );

  const [
    totalTitles,
    totalUsers,
    borrowed,
    returnRequested,
    overdue,
    activeReservations,
    booksByCategory,
    booksByFormat,
    loansByType,
    topBooks,
    loansPerMonthRaw,
  ] = await Promise.all([
    // همزمان چندین شمارش و تجمیع انجام بده
    Book.countDocuments(),
    User.countDocuments(),
    Loan.countDocuments({ status: "borrowed" }),
    Loan.countDocuments({ status: "return_requested" }),
    Loan.countDocuments({ status: "overdue" }),
    Reservation.countDocuments({ isActive: true }),
    Book.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]), // دسته‌بندی کتاب‌ها و تعداد هر دسته
    Book.aggregate([{ $group: { _id: "$format", count: { $sum: 1 } } }]),
    Loan.aggregate([{ $group: { _id: "$type", count: { $sum: 1 } } }]),
    // پنج کتابی که بیشترین امانت را داشته‌اند
    Loan.aggregate([
      { $group: { _id: "$book", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          // اطلاعات کتاب را از مجموعه‌ی books بیاور
          from: "books",
          localField: "_id",
          foreignField: "_id",
          as: "book",
        },
      },
      { $unwind: "$book" },
      {
        $project: {
          _id: 0,
          title: "$book.title",
          author: "$book.author",
          count: 1,
        },
      },
    ]),
    // امانت‌ها در هر ماه طی ۶ ماه گذشته
    Loan.aggregate([
      { $match: { issueDate: { $gte: since } } },
      {
        $group: {
          _id: {
            year: { $year: "$issueDate" },
            month: { $month: "$issueDate" },
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  // ماه‌های بدون امانت هم با صفر برگردند تا نمودار فرانت ناقص نباشد
  const monthMap = new Map(
    loansPerMonthRaw.map((m) => [`${m._id.year}-${m._id.month}`, m.count]),
  );
  // پر کردن ماه‌های بدون امانت با صفر
  const loansPerMonth = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    const d = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1),
    );
    // به جای استفاده از $year/$month در MongoDB، از getUTCFullYear/getUTCMonth استفاده می‌کنیم تا با زمان UTC هماهنگ باشد
    const year = d.getUTCFullYear();
    const month = d.getUTCMonth() + 1;
    loansPerMonth.push({
      year,
      month,
      count: monthMap.get(`${year}-${month}`) || 0,
    });
  }

  // برای تبدیل آرایه‌ای از اشیاء به یک شیء با کلید-مقدار، از toMap استفاده می‌کنیم
  const toMap = (arr) =>
    Object.fromEntries(arr.map((x) => [x._id || "unknown", x.count]));

  // آمار را به فرانت برگردان
  res.status(200).json({
    success: true,
    stats: {
      totalTitles,
      totalUsers,
      activeLoans: borrowed + returnRequested + overdue,
      overdueLoans: overdue,
      pendingReturns: returnRequested,
      activeReservations,
      booksByCategory: booksByCategory.map((c) => ({
        category: c._id,
        count: c.count,
      })),
      booksByFormat: toMap(booksByFormat), // { physical: 3, digital: 1, both: 2 }
      loansByType: { physical: 0, digital: 0, ...toMap(loansByType) },
      topBooks,
      loansPerMonth,
    },
  });
});
