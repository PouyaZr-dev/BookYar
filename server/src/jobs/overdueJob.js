import cron from "node-cron";
import { Loan } from "../models/Loan.js";

// ۱) امانت‌های فیزیکی سررسیدشده → overdue
// ۲) امانت‌های دیجیتال سررسیدشده → خودکار پایان می‌یابد (returned)
export const markOverdueLoans = async () => {
  try {
    const now = new Date();

    // امانت‌های فیزیکی سررسیدشده را به وضعیت overdue تغییر بده
    const overdue = await Loan.updateMany(
      { status: "borrowed", type: "physical", dueDate: { $lt: now } },
      { status: "overdue" },
    );
    // امانت‌های دیجیتال سررسیدشده را به وضعیت returned تغییر بده
    if (overdue.modifiedCount)
      console.log(`Marked ${overdue.modifiedCount} loan(s) as overdue`);

    // امانت‌های دیجیتال سررسیدشده را به وضعیت returned تغییر بده
    const expired = await Loan.updateMany(
      {
        type: "digital",
        status: { $in: ["borrowed", "overdue"] },
        dueDate: { $lt: now },
      },
      { status: "returned", returnDate: now },
    );
    // امانت‌های دیجیتال سررسیدشده را به وضعیت returned تغییر بده
    if (expired.modifiedCount)
      console.log(`Expired ${expired.modifiedCount} digital loan(s)`);
  } catch (e) {
    console.error("Overdue job failed:", e.message);
  }
};
// شروع کاربری برای بررسی امانت‌های سررسیدشده
export const startOverdueJob = () => {
  markOverdueLoans(); // یک‌بار هنگام بالا آمدن سرور
  cron.schedule("0 * * * *", markOverdueLoans);
};
