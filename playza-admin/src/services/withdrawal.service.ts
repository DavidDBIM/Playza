import { apiClient } from "../lib/api-client";
import type { WithdrawalsResponse } from "../types/withdrawal";

export const withdrawalService = {
  list: async (params: { status?: string; page?: number; limit?: number; search?: string }) => {
    const { data } = await apiClient.get<{ success: boolean; data: WithdrawalsResponse }>(
      "/admin/withdrawals",
      { params }
    );
    return data.data;
  },

  markPaid: async (id: string) => {
    const { data } = await apiClient.post<{ success: boolean; message: string }>(
      `/admin/withdrawals/${id}/paid`
    );
    return data;
  },

  reject: async (id: string, reason: string) => {
    const { data } = await apiClient.post<{ success: boolean; message: string }>(
      `/admin/withdrawals/${id}/reject`,
      { reason }
    );
    return data;
  },
};