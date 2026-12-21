import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { withdrawalService } from "../services/withdrawal.service";

export const useAdminWithdrawals = (params: {
  status?: string;
  page?: number;
  limit?: number;
  search?: string;
}) =>
  useQuery({
    queryKey: ["admin", "withdrawals", params],
    queryFn: () => withdrawalService.list(params),
    refetchInterval: 30 * 1000, // new requests show up without a manual refresh
  });

export const useMarkWithdrawalPaid = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => withdrawalService.markPaid(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "withdrawals"] }),
  });
};

export const useRejectWithdrawal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => withdrawalService.reject(id, reason),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin", "withdrawals"] }),
  });
};