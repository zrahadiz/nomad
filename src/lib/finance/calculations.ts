import type { financialAccount, transaction } from "@/types/finances";

import {
  fromMinorUnits,
  getCurrencyDecimalDigits,
  getCurrencyLocale,
} from "@/lib/finance/currency";

export function getAccountBalance(
  account: financialAccount,
  transactions: transaction[],
): number {
  return transactions.reduce((balance, item) => {
    if (
      item.workspaceId !== account.workspaceId ||
      item.accountId !== account.id ||
      item.currency !== account.currency
    ) {
      return balance;
    }

    switch (item.type) {
      case "income":
      case "transfer_in":
        return balance + item.amountMinor;

      case "expense":
      case "transfer_out":
        return balance - item.amountMinor;

      case "balance_adjustment":
        if (item.adjustmentDirection === "increase") {
          return balance + item.amountMinor;
        }

        if (item.adjustmentDirection === "decrease") {
          return balance - item.amountMinor;
        }

        return balance;

      default:
        return balance;
    }
  }, account.initialBalanceMinor);
}

export function getWorkspaceBalance(
  workspaceId: string,
  accounts: financialAccount[],
  transactions: transaction[],
): number {
  const workspaceAccounts = accounts.filter(
    (account) => account.workspaceId === workspaceId,
  );

  // This total is valid only when all accounts share one currency.
  const currencies = new Set(
    workspaceAccounts.map((account) => account.currency),
  );

  if (currencies.size > 1) {
    throw new Error(
      "Cannot total accounts with different currencies without conversion.",
    );
  }

  return workspaceAccounts.reduce(
    (total, account) => total + getAccountBalance(account, transactions),
    0,
  );
}

export function formatMoney(
  amountMinor: number,
  currency = "MYR",
  locale?: string,
): string {
  const amount = fromMinorUnits(amountMinor, currency);
  const decimalDigits = getCurrencyDecimalDigits(currency);

  return new Intl.NumberFormat(locale ?? getCurrencyLocale(currency), {
    style: "currency",
    currency,
    minimumFractionDigits: decimalDigits,
    maximumFractionDigits: decimalDigits,
  }).format(amount);
}
