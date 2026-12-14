import { Library, BookOpen, Clock, Sparkles } from "lucide-react";

const features = [
  {
    icon: Library,
    title: "امانت کتاب چاپی",
    text: "کتاب را آنلاین امانت بگیر و از کتابخانه تحویل بگیر.",
  },
  {
    icon: BookOpen,
    title: "مطالعه‌ی آنلاین",
    text: "کتاب‌های دیجیتال را در مدت امانت بخوان و از آخرین صفحه ادامه بده.",
  },
  {
    icon: Clock,
    title: "رزرو و صف انتظار",
    text: "کتاب امانت‌رفته را رزرو کن تا وقتی آزاد شد برایت نگه داشته شود.",
  },
];

export default function BrandPanel() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-br from-brand-900 via-brand-800 to-brand-700 p-12 text-white lg:flex lg:w-1/2">
      <div className="pointer-events-none absolute -start-24 -top-24 size-96 rounded-full bg-gold-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -end-24 size-96 rounded-full bg-brand-300/10 blur-3xl" />

      <div className="relative z-10 flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-xl bg-gold-400 text-brand-900">
          <Library className="size-6" />
        </span>
        <div>
          <p className="text-xl font-extrabold">بوک‌یار</p>
          <p className="text-xs text-brand-200">
            سامانه‌ی هوشمند مدیریت کتابخانه
          </p>
        </div>
      </div>

      <div className="relative z-10 py-12">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-xs font-medium text-gold-300">
          <Sparkles className="size-3.5" />
          <span>کتابخانه‌ی شما، همیشه همراهتان</span>
        </div>
        <h1 className="mb-4 text-4xl font-extrabold leading-snug">
          کتاب را پیدا کن،
          <br />
          <span className="text-gold-300">هر جا که هستی بخوان.</span>
        </h1>
        <p className="max-w-md leading-relaxed text-brand-100">
          جست‌وجو در فهرست کتاب‌ها، امانت چاپی و دیجیتال، رزرو و پیگیری امانت‌ها
          همه در یک جا.
        </p>

        <ul className="mt-10 space-y-4">
          {features.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10">
                <Icon className="size-5 text-gold-300" />
              </span>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-brand-200">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <p className="relative z-10 text-xs text-brand-300">© بوک‌یار</p>
    </div>
  );
}
