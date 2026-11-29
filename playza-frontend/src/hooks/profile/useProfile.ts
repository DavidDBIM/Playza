import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getProfileApi,
  updateProfileApi,
  getGameHistoryApi,
  getGameStatsApi,
  getBankAccountsApi,
  addBankAccountApi,
  setPrimaryBankAccountApi,
  removeBankAccountApi,
} from "../../api/profile.api";
import type { UpdateProfilePayload } from "../../api/profile.api";

// Auth lives in an httpOnly cookie now — queries just attempt the call and
// rely on the backend's 401 to signal "not logged in" rather than gating
// on a client-readable token.
export const useProfile = () => {
  return useQuery({
    queryKey: ["profile"],
    queryFn: getProfileApi,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdateProfilePayload) => updateProfileApi(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      queryClient.invalidateQueries({ queryKey: ["users", "me"] });
      queryClient.invalidateQueries({ queryKey: ["loyalty", "me"] });
    },
  });
};

// Lifetime totals across the player's whole history (the history list itself is paged).
export const useGameStats = () => {
  return useQuery({
    queryKey: ["profile", "stats"],
    queryFn: getGameStatsApi,
    staleTime: 30 * 1000,
    retry: false,
  });
};

export const useGameHistory = (page = 1, limit = 20) => {
  return useQuery({
    queryKey: ["profile", "history", page, limit],
    queryFn: () => getGameHistoryApi(page, limit),
    staleTime: 0, // Always fetch fresh — backend is protected from CDN caching
    gcTime: 0,    // Don't keep in memory either — force fresh on every mount
    retry: false,
  });
};

export const useBankAccounts = () => {
  return useQuery({
    queryKey: ["profile", "bank-accounts"],
    queryFn: getBankAccountsApi,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useAddBankAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: addBankAccountApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", "bank-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
};

export const useSetPrimaryBankAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: setPrimaryBankAccountApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", "bank-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
};

export const useRemoveBankAccount = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: removeBankAccountApi,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile", "bank-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
};