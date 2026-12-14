import { Book } from "../models/Book.js";
import { Reservation } from "../models/Reservation.js";

export const HOLD_HOURS = 48;

const holdUpdate = () => ({
  status: "notified",
  notifiedAt: new Date(),
  expiresAt: new Date(Date.now() + HOLD_HOURS * 60 * 60 * 1000),
});

const FIFO = { createdAt: 1, _id: 1 };

// یک نسخه‌ی فیزیکی آزاد شد:
// اگر کسی در صف است، نسخه برای نفر اول نگه داشته می‌شود؛ وگرنه به موجودی برمی‌گردد.
export const releaseCopy = async (bookId) => {
  const next = await Reservation.findOneAndUpdate(
    { book: bookId, status: "waiting", isActive: true },
    holdUpdate(),
    { sort: FIFO, new: true },
  );
  if (next) return next;

  await Book.updateOne({ _id: bookId }, { $inc: { availableQuantity: 1 } });
  return null;
};

// موجودی کتاب زیاد شده (یا هم‌زمانی پیش آمده) و ممکن است کسی در صف باشد:
// تا وقتی موجودی و نفر منتظر هست، برای نفرات صف نسخه نگه می‌دارد.
export const fillQueueFromStock = async (bookId) => {
  while (true) {
    const taken = await Book.findOneAndUpdate(
      { _id: bookId, availableQuantity: { $gt: 0 } },
      { $inc: { availableQuantity: -1 } },
    );
    if (!taken) return;

    const next = await Reservation.findOneAndUpdate(
      { book: bookId, status: "waiting", isActive: true },
      holdUpdate(),
      { sort: FIFO, new: true },
    );
    if (!next) {
      // کسی منتظر نیست؛ نسخه را برگردان
      await Book.updateOne({ _id: bookId }, { $inc: { availableQuantity: 1 } });
      return;
    }
  }
};
