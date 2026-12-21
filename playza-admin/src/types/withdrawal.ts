export interface WithdrawalRecord {
  id: string;
  reference: string;
  userId: string;
  username: string;
  email: string;
  fullName: string;
  amount: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  /** pending = waiting to be paid, successful = paid, failed = rejected & refunded */
  status: "pending" | "successful" | "failed";
  reason: string | null;
  requestedAt: string;
  processedAt: string | null;
}

export interface WithdrawalStats {
  pendingCount: number;
  pendingTotal: number;
  paidToday: number;
  totalPaid: number;
  rejectedCount: number;
}

export interface WithdrawalsResponse {
  withdrawals: WithdrawalRecord[];
  total: number;
  page: number;
  limit: number;
  stats: WithdrawalStats;
}