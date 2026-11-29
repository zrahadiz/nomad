import { getCurrencyDecimalDigits } from "@/lib/finance/currency";
import type { SortFilter, transactionFilter } from "@/types/transaction";

type TransactionFilterItem = {
  id: string;
  type: string;
  description?: string | null;
  categoryId?: string | null;
  accountId: string;
  date: string;
  createdAt: string;
  amountMinor: number;
};

type NamedItem = {
  name: string;
};

type DateRange = {
  start: string;
  end: string;
} | null;

export type TransactionFilters = {
  activeFilter: transactionFilter;
  searchQuery: string;
  dateRange: DateRange;
  selectedCategoryIds: string[];
  selectedAccountIds: string[];
  minimumAmount: string;
  maximumAmount: string;
  currency: string;
  categoryMap: ReadonlyMap<string, NamedItem>;
  accountMap: ReadonlyMap<string, NamedItem>;
  sortBy: SortFilter;
};

export function filterAndSortTransactions<T extends TransactionFilterItem>(
  transactions: T[],
  filters: TransactionFilters,
): T[] {
  const {
    activeFilter,
    searchQuery,
    dateRange,
    selectedCategoryIds,
    selectedAccountIds,
    minimumAmount,
    maximumAmount,
    currency,
    categoryMap,
    accountMap,
    sortBy,
  } = filters;

  const query = searchQuery.trim().toLowerCase();
  const decimalDigits = getCurrencyDecimalDigits(currency);

  const minimumMinor =
    minimumAmount.trim() !== ""
      ? Number(minimumAmount) * 10 ** decimalDigits
      : null;

  const maximumMinor =
    maximumAmount.trim() !== ""
      ? Number(maximumAmount) * 10 ** decimalDigits
      : null;

  const result = transactions.filter((item) => {
    // Transaction type
    if (activeFilter === "transfers") {
      if (item.type !== "transfer_out" && item.type !== "transfer_in") {
        return false;
      }
    } else if (activeFilter !== "all" && item.type !== activeFilter) {
      return false;
    }

    // Search
    if (query) {
      const category = item.categoryId
        ? categoryMap.get(item.categoryId)
        : undefined;

      const account = accountMap.get(item.accountId);

      const searchableText = [
        item.description ?? "",
        category?.name ?? "",
        account?.name ?? "",
        item.type.replace("_", " "),
      ]
        .join(" ")
        .toLowerCase();

      if (!searchableText.includes(query)) {
        return false;
      }
    }

    // Date range
    if (dateRange) {
      const transactionDate = item.date.slice(0, 10);

      if (
        transactionDate < dateRange.start ||
        transactionDate > dateRange.end
      ) {
        return false;
      }
    }

    // Categories
    if (
      selectedCategoryIds.length > 0 &&
      (!item.categoryId || !selectedCategoryIds.includes(item.categoryId))
    ) {
      return false;
    }

    // Accounts
    if (
      selectedAccountIds.length > 0 &&
      !selectedAccountIds.includes(item.accountId)
    ) {
      return false;
    }

    // Minimum amount
    if (minimumMinor !== null && item.amountMinor < minimumMinor) {
      return false;
    }

    // Maximum amount
    if (maximumMinor !== null && item.amountMinor > maximumMinor) {
      return false;
    }

    return true;
  });

  // Sorting
  return result.sort((a, b) => {
    switch (sortBy) {
      case "oldest":
        return (
          a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
        );

      case "highest":
        return b.amountMinor - a.amountMinor;

      case "lowest":
        return a.amountMinor - b.amountMinor;

      case "newest":
      default:
        return (
          b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
        );
    }
  });
}
