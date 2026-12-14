import { AlertTriangle } from "lucide-react";
import Button from "./Button";
import { errorText } from "../../utils/errors";

export default function ErrorState({ error, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-red-200 bg-red-50 px-6 py-14 text-center">
      <AlertTriangle className="mb-3 size-10 text-red-500" />
      <p className="max-w-md text-sm text-red-700">{errorText(error)}</p>
      {onRetry && (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          تلاش دوباره
        </Button>
      )}
    </div>
  );
}
