import axiosInstance from "./axiosInstance";

export interface WalletBalance {
  balance: number;
  total_deposited: number;
  total_withdrawn: number;
}

export interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'bet' | 'win' | 'refund' | 'game_entry' | 'winnings' | string;
  amount: number;
  status: 'pending' | 'successful' | 'failed' | 'cancelled' | string;
  reference: string;
  created_at: string;
  meta?: Record<string, unknown>;
}

export interface TransactionHistoryResponse {
  transactions: Transaction[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface Bank {
  name: string;
  code: string;
}

export interface InitializeDepositResponse {
  authorization_url: string;
  reference: string;
  amount: number;
  fee: number;
  total: number;
}

export interface VerifyDepositResponse {
  status: "successful" | "pending" | "failed";
  amount?: number;
}

export const walletApi = {
  getWallet: async (): Promise<WalletBalance> => {
    const response = await axiosInstance.get("/wallet/balance");
    return response.data.data;
  },

  initializeDeposit: async (
    amount: number,
    method?: "card" | "transfer"
  ): Promise<InitializeDepositResponse> => {
    const response = await axiosInstance.post("/wallet/deposit/initialize", { amount, method });
    return response.data.data;
  },

  verifyDeposit: async (reference: string): Promise<VerifyDepositResponse> => {
    const response = await axiosInstance.get(`/wallet/deposit/verify/${reference}`);
    return response.data.data;
  },

  requestWithdrawal: async (data: {
    amount: number;
    bank_account_id: string;
  }): Promise<{ message: string; reference: string }> => {
    const response = await axiosInstance.post("/wallet/withdraw", data);
    return response.data.data;
  },

  getTransactionHistory: async (page = 1, limit = 20): Promise<TransactionHistoryResponse> => {
    const response = await axiosInstance.get(`/wallet/transactions?page=${page}&limit=${limit}`);
    return response.data.data;
  },

  getBankList: async (): Promise<Bank[]> => {
    const response = await axiosInstance.get("/wallet/banks");
    return response.data.data;
  },

  verifyBankAccount: async (account_number: string, bank_code: string) => {
    const response = await axiosInstance.post("/wallet/verify-account", {
      account_number,
      bank_code,
    });
    return response.data.data;
  },
};