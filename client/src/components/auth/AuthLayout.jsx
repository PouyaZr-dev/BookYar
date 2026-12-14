import { Library } from "lucide-react";
import BrandPanel from "./BrandPanel";

export default function AuthLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-paper">
      <BrandPanel />
      <div className="flex w-full items-center justify-center p-6 sm:p-12 lg:w-1/2">
        <div className="w-full max-w-md">
          {/* لوگو فقط در موبایل (پنل برند در موبایل مخفی است) */}
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <span className="flex size-10 items-center justify-center rounded-xl bg-brand-700 text-white">
              <Library className="size-5" />
            </span>
            <span className="text-lg font-extrabold text-brand-800">
              بوک‌یار
            </span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
