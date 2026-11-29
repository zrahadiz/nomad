import type { transactionFilter } from "@/types/transaction";

export const TRANSACTION_FILTERS: {
  labelKey: string;
  value: transactionFilter;
}[] = [
  { labelKey: "transactions.filters.all", value: "all" },
  { labelKey: "transactions.filters.expenses", value: "expense" },
  { labelKey: "transactions.filters.income", value: "income" },
  { labelKey: "transactions.filters.transfers", value: "transfers" },
];
