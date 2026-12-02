import type { ReactNode } from "react";

export type NewTransactionType = "expense" | "income" | "transfer";

export type TransferRateMode = "manual" | "actual";

export type PeriodFilter =
  | "all"
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "this_year"
  | "custom";

export type SortFilter = "newest" | "oldest" | "highest" | "lowest";

export type FilterCategory = {
  id: string;
  name: string;
  type: "income" | "expense";
  icon: string | null;
  color: string | null;
};

export type FilterAccount = {
  id: string;
  name: string;
  type: string;
  icon: string | null;
  color: string | null;
};

export type transactionFilter = "all" | "expense" | "income" | "transfers";

export type TransactionSheetOption = {
  id: string;
  label: string;
  description?: string;
  leading?: ReactNode;
};

export type TransactionSegmentOption<T extends string> = {
  label: string;
  value: T;
  icon?: import("lucide-react-native").LucideIcon;
  color?: string;
  background?: string;
};
