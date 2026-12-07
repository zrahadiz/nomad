import type { transaction } from "@/types/finances";

export type TransactionTotals = {
  totalIncome: number;
  totalExpenses: number;
  totalTransferIn: number;
  totalTransferOut: number;
  totalAdjustmentIncrease: number;
  totalAdjustmentDecrease: number;
  netBalanceChange: number;
};

export function calculateTransactionTotals(
  transactions: transaction[],
): TransactionTotals {
  const totals = transactions.reduce(
    (result, transaction) => {
      switch (transaction.type) {
        case "income":
          result.totalIncome += transaction.amountMinor;
          break;

        case "expense":
          result.totalExpenses += transaction.amountMinor;
          break;

        case "transfer_in":
          result.totalTransferIn += transaction.amountMinor;
          break;

        case "transfer_out":
          result.totalTransferOut += transaction.amountMinor;
          break;

        case "balance_adjustment":
          if (transaction.adjustmentDirection === "increase") {
            result.totalAdjustmentIncrease += transaction.amountMinor;
          } else if (transaction.adjustmentDirection === "decrease") {
            result.totalAdjustmentDecrease += transaction.amountMinor;
          }
          break;
      }

      return result;
    },
    {
      totalIncome: 0,
      totalExpenses: 0,
      totalTransferIn: 0,
      totalTransferOut: 0,
      totalAdjustmentIncrease: 0,
      totalAdjustmentDecrease: 0,
      netBalanceChange: 0,
    },
  );

  totals.netBalanceChange =
    totals.totalIncome -
    totals.totalExpenses +
    totals.totalTransferIn -
    totals.totalTransferOut +
    totals.totalAdjustmentIncrease -
    totals.totalAdjustmentDecrease;

  return totals;
}
