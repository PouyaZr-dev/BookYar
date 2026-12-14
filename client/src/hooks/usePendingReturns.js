import { useQuery } from "@tanstack/react-query";
import { getAllLoans } from "../api/loans";

export function usePendingReturns(enabled = true) {
  const q = useQuery({
    queryKey: ["admin", "pending-returns"],
    queryFn: () => getAllLoans({ status: "return_requested", limit: 1 }),
    refetchInterval: 60_000,
    enabled,
  });
  return q.data?.pendingReturns ?? 0;
}
