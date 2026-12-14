import { AlertCircle } from "lucide-react";

export default function AuthError({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
    >
      <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-500" />
      <span>{message}</span>
    </div>
  );
}
