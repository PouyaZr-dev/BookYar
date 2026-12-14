import { fa } from "../../utils/format";

const tones = {
  brand: "bg-brand-50 text-brand-700",
  gold: "bg-gold-300/25 text-gold-600",
  red: "bg-red-50 text-red-600",
};

export default function StatCard({ icon: Icon, label, value, tone = "brand" }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5">
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}
      >
        <Icon className="size-6" />
      </span>
      <div>
        <p className="text-2xl font-extrabold text-ink">{fa(value)}</p>
        <p className="text-sm text-muted">{label}</p>
      </div>
    </div>
  );
}
