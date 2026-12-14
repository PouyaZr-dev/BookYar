export default function BookCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-line bg-white">
      <div className="aspect-[2/3] bg-paper-2" />
      <div className="space-y-2 p-4">
        <div className="h-3 w-1/3 rounded bg-paper-2" />
        <div className="h-4 w-4/5 rounded bg-paper-2" />
        <div className="h-3 w-1/2 rounded bg-paper-2" />
      </div>
    </div>
  );
}
