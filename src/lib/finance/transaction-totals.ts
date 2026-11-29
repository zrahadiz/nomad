import type { transaction } from "@/types/finances";

export type TransactionTotals = {
  totalIncome: number;
  totalExpenses: number;
  totalTransferIn: number;
  totalTransferOut: number;
};

export function calculateTransactionTotals(
  transactions: transaction[],
): TransactionTotals {
  return transactions.reduce(
    (totals, transaction) => {
      switch (transaction.type) {
        case "income":
          totals.totalIncome += transaction.amountMinor;
          break;

        case "expense":
          totals.totalExpenses += transaction.amountMinor;
          break;

        case "transfer_in":
          totals.totalTransferIn += transaction.amountMinor;
          break;

        case "transfer_out":
          totals.totalTransferOut += transaction.amountMinor;
          break;

        // Balance adjustments are excluded from these totals.
        case "balance_adjustment":
          break;
      }

      return totals;
    },
    {
      totalIncome: 0,
      totalExpenses: 0,
      totalTransferIn: 0,
      totalTransferOut: 0,
    },
  );
}
