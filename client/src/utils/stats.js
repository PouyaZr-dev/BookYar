const monthName = new Intl.DateTimeFormat("fa-IR-u-ca-gregory", {
  month: "long",
});

// ۶ ماه اخیر (میلادی)؛ ماه‌های بدون امانت صفر می‌شوند
export function buildMonthSeries(loansPerMonth = [], months = 6) {
  const counts = new Map(
    loansPerMonth.map((m) => [`${m.year}-${m.month}`, m.count]),
  );
  const now = new Date();
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(
      now.getFullYear(),
      now.getMonth() - (months - 1 - i),
      15,
    );
    return {
      label: monthName.format(d),
      count: counts.get(`${d.getFullYear()}-${d.getMonth() + 1}`) ?? 0,
    };
  });
}
