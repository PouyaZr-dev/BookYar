import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Book } from "../models/Book.js";
import { Loan } from "../models/Loan.js";
import { Reservation } from "../models/Reservation.js";
import { ReadingProgress } from "../models/ReadingProgress.js";
import { PDF_DIR } from "../middleware/upload.js";

const DAY = 24 * 60 * 60 * 1000;
const isProd = process.env.NODE_ENV === "production";

// ---------------------------------------------------------------
// ساخت یک PDF ساده و معتبر (فقط متن لاتین) برای تست خواننده
// ---------------------------------------------------------------
const makePdf = (pageCount) => {
  const objs = [];
  const kids = [];
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";

  for (let i = 0; i < pageCount; i++) {
    const pageId = 4 + i * 2;
    const contentId = pageId + 1;
    kids.push(`${pageId} 0 R`);
    const stream = `BT /F1 28 Tf 72 700 Td (BookYar sample - page ${i + 1} of ${pageCount}) Tj ET`;
    objs[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] ` +
      `/Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`;
    objs[contentId] =
      `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`;
  }
  objs[2] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pageCount} >>`;

  let out = "%PDF-1.4\n";
  const offsets = [];
  for (let id = 1; id < objs.length; id++) {
    offsets[id] = Buffer.byteLength(out);
    out += `${id} 0 obj\n${objs[id]}\nendobj\n`;
  }
  const xrefPos = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objs.length; id++) {
    out += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return Buffer.from(out, "utf8");
};

const seedPdfName = (isbn) => `seed-${isbn}.pdf`;

// ---------------------------------------------------------------
// داده‌ی کتاب‌ها
// برای کتاب‌های digital/both تعداد صفحه = تعداد صفحه‌ی PDF نمونه است
// ---------------------------------------------------------------
const books = [
  {
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "9780132350884",
    category: "Programming",
    language: "English",
    publisher: "Prentice Hall",
    format: "physical",
    quantity: 3,
    pages: 464,
    description: "A handbook of agile software craftsmanship.",
  },
  {
    title: "The Pragmatic Programmer",
    author: "Andrew Hunt",
    isbn: "9780135957059",
    category: "Programming",
    language: "English",
    format: "both",
    quantity: 2,
    pages: 12,
    description: "Your journey to mastery.",
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    isbn: "9780735211292",
    category: "Self-help",
    language: "English",
    format: "physical",
    quantity: 4,
    pages: 320,
    description: "Tiny changes, remarkable results.",
  },
  {
    title: "1984",
    author: "George Orwell",
    isbn: "9780451524935",
    category: "Fiction",
    language: "English",
    format: "digital",
    pages: 10,
    description: "Dystopian novel.",
  },
  {
    title: "Sapiens",
    author: "Yuval Noah Harari",
    isbn: "9780062316110",
    category: "History",
    language: "English",
    format: "physical",
    quantity: 2,
    pages: 443,
    description: "A brief history of humankind.",
  },
  {
    title: "بوف کور",
    author: "صادق هدایت",
    isbn: "9789640000011",
    category: "Fiction",
    language: "فارسی",
    format: "digital",
    pages: 8,
    description: "نمونه‌ی کتاب دیجیتال فارسی برای تست.",
  },
  {
    title: "شازده کوچولو",
    author: "آنتوان دو سنت‌اگزوپری",
    translator: "احمد شاملو",
    isbn: "9789640000028",
    category: "Fiction",
    language: "فارسی",
    format: "both",
    quantity: 2,
    pages: 10,
    description: "نمونه‌ی کتاب با هر دو نسخه‌ی چاپی و دیجیتال.",
  },
  {
    // فقط یک نسخه؛ برای تست صف رزرو
    title: "Deep Work",
    author: "Cal Newport",
    isbn: "9781455586691",
    category: "Self-help",
    language: "English",
    format: "physical",
    quantity: 1,
    pages: 304,
    description: "Rules for focused success in a distracted world.",
  },
];

const monthsAgo = (n) => {
  const d = new Date();
  d.setMonth(d.getMonth() - n);
  d.setDate(10);
  return d;
};

// ---------------------------------------------------------------
const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  // ----- پاک‌سازی -----
  if (process.argv.includes("--reset")) {
    if (isProd && !process.argv.includes("--force")) {
      console.error("Refusing to --reset in production (use --force).");
      process.exit(1);
    }
    await Promise.all([
      User.deleteMany(),
      Book.deleteMany(),
      Loan.deleteMany(),
      Reservation.deleteMany(),
      ReadingProgress.deleteMany(),
    ]);
    // فقط PDF های ساخته‌شده توسط خود سید پاک می‌شوند
    for (const f of fs.readdirSync(PDF_DIR)) {
      if (f.startsWith("seed-")) fs.unlinkSync(path.join(PDF_DIR, f));
    }
    console.log("Database cleared");
  }

  // ----- ادمین -----
  const adminEmail = (
    process.env.ADMIN_EMAIL || "admin@bookyar.com"
  ).toLowerCase();
  if (!(await User.findOne({ email: adminEmail }))) {
    await User.create({
      name: "Admin",
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD || "Admin12345",
      role: "admin",
    });
    console.log(`Admin created: ${adminEmail}`);
  }

  // ----- کتاب‌ها -----
  const byIsbn = new Map();
  for (const b of books) {
    let doc = await Book.findOne({ isbn: b.isbn });
    if (doc) {
      console.log(`Skipped (exists): ${b.title}  → use --reset to refresh`);
    } else {
      const data = { ...b };
      if (b.format !== "physical") {
        const name = seedPdfName(b.isbn);
        fs.writeFileSync(path.join(PDF_DIR, name), makePdf(b.pages));
        data.pdfFile = name;
      }
      doc = await Book.create(data);
    }
    byIsbn.set(b.isbn, doc);
  }

  // ----- داده‌ی نمونه (فقط محیط توسعه و فقط اگر هنوز امانتی نیست) -----
  if (!isProd && (await Loan.countDocuments()) === 0) {
    const demoEmail = "user@bookyar.com";
    let demo = await User.findOne({ email: demoEmail });
    if (!demo) {
      demo = await User.create({
        name: "Demo User",
        email: demoEmail,
        password: "User12345",
        role: "user",
      });
      console.log(`Demo user created: ${demoEmail} / User12345`);
    }

    // امانت‌های برگشت‌داده‌شده در ۵ ماه گذشته (برای نمودار داشبورد)
    const list = [...byIsbn.values()];
    const months = [5, 5, 4, 3, 3, 3, 2, 1, 1];
    for (let i = 0; i < months.length; i++) {
      const book = list[i % list.length];
      const issueDate = monthsAgo(months[i]);
      await Loan.create({
        user: demo._id,
        book: book._id,
        type: book.format === "digital" ? "digital" : "physical",
        issueDate,
        dueDate: new Date(issueDate.getTime() + 14 * DAY),
        returnDate: new Date(issueDate.getTime() + 10 * DAY),
        status: "returned",
      });
    }

    // یک امانت فیزیکی فعال (موجودی هم کم می‌شود)
    const clean = byIsbn.get("9780132350884");
    await Loan.create({
      user: demo._id,
      book: clean._id,
      type: "physical",
      dueDate: new Date(Date.now() + 10 * DAY),
    });
    await Book.updateOne(
      { _id: clean._id },
      { $inc: { availableQuantity: -1 } },
    );

    // یک امانت دیجیتال فعال
    const orwell = byIsbn.get("9780451524935");
    await Loan.create({
      user: demo._id,
      book: orwell._id,
      type: "digital",
      dueDate: new Date(Date.now() + 12 * DAY),
    });

    console.log("Demo loans created");
  }

  console.log("Seed finished");
  await mongoose.disconnect();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
