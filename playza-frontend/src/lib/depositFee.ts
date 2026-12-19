// Single source of truth for the deposit fee shown in the UI.
// The server recalculates it independently (calculateDepositFee in
// playza-backend/src/modules/wallet/wallet.service.ts) — keep the two in sync.
export const MIN_DEPOSIT = 100;

export function calculateDepositFee(amount: number): number {
  return Math.max(50, Math.ceil(amount * 0.015));
}