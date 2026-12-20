import { useEffect, useMemo, useState } from "react";

import { useRouter } from "expo-router";
import {
  Filter,
  Plus,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeScreen } from "@/components/layout/safe-screen";
import {
  AppliedFilterChips,
  buildAppliedFilters,
} from "@/components/transactions/applied-filter-chips";
import {
  TransactionFilterModal,
  periods,
} from "@/components/transactions/transaction-filter-modal";
import { TransactionList } from "@/components/transactions/transaction-list";
import TransactionSummaryCard from "@/components/transactions/transaction-summary-card";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";
import { TRANSACTION_FILTERS } from "@/constants/transaction-filter";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { formatConvertedMoney } from "@/lib/finance/currency-converter";
import { filterAndSortTransactions } from "@/lib/finance/transaction-filters";
import { calculateTransactionTotals } from "@/lib/finance/transaction-totals";
import { getPeriodRange } from "@/lib/helper/date";
import { getCountryFlag } from "@/lib/helper/get-country-flag";

import { useCategoryStore } from "@/stores/use-category-store";
import { useCurrencyConverterStore } from "@/stores/use-currency-converter-store";
import { useFinanceStore } from "@/stores/use-finance-store";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

import type {
  PeriodFilter,
  SortFilter,
  transactionFilter,
} from "@/types/transaction";

export default function TransactionsScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();

  // ---------------------------------------------------------------------------
  // Local state
  // ---------------------------------------------------------------------------

  const [activeFilter, setActiveFilter] = useState<transactionFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isFilterVisible, setIsFilterVisible] = useState(false);

  const [selectedPeriod, setSelectedPeriod] =
    useState<PeriodFilter>("this_month");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedAccountIds, setSelectedAccountIds] = useState<string[]>([]);

  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  const [minimumAmount, setMinimumAmount] = useState("");
  const [maximumAmount, setMaximumAmount] = useState("");

  const [sortBy, setSortBy] = useState<SortFilter>("newest");

  // ---------------------------------------------------------------------------
  // Store selectors
  // ---------------------------------------------------------------------------

  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const workspaces = useWorkspaceStore((state) => state.workspaces);

  const accounts = useFinanceStore((state) => state.accounts);
  const transactions = useFinanceStore((state) => state.transactions);

  const transactionsLoading = useFinanceStore(
    (state) => state.transactionsLoading,
  );
  const transactionsError = useFinanceStore((state) => state.transactionsError);

  const fetchTransactions = useFinanceStore((state) => state.fetchTransactions);
  const fetchTransfers = useFinanceStore((state) => state.fetchTransfers);

  const categories = useCategoryStore((state) => state.categories);

  const converter = useCurrencyConverterStore((state) => state.converter);
  const loadedWorkspaceId = useCurrencyConverterStore(
    (state) => state.loadedWorkspaceId,
  );
  const fetchConverter = useCurrencyConverterStore(
    (state) => state.fetchConverter,
  );

  // ---------------------------------------------------------------------------
  // Workspace information
  // ---------------------------------------------------------------------------

  const workspace = workspaces.find((item) => item.id === activeWorkspaceId);
  const currency = workspace?.currency_code ?? "MYR";
  const flag = getCountryFlag(workspace?.country_code);

  const accent = useWorkspaceAccent();

  const activeConverter =
    loadedWorkspaceId === activeWorkspaceId ? converter : null;

  // ---------------------------------------------------------------------------
  // Workspace-scoped data
  // ---------------------------------------------------------------------------

  const workspaceAccounts = useMemo(
    () =>
      accounts.filter((account) => account.workspaceId === activeWorkspaceId),
    [accounts, activeWorkspaceId],
  );

  const workspaceTransactions = useMemo(
    () =>
      transactions.filter(
        (transaction) => transaction.workspaceId === activeWorkspaceId,
      ),
    [transactions, activeWorkspaceId],
  );

  const activeCategories = useMemo(
    () => categories.filter((category) => !category.isArchived),
    [categories],
  );

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const accountMap = useMemo(
    () => new Map(workspaceAccounts.map((account) => [account.id, account])),
    [workspaceAccounts],
  );

  // ---------------------------------------------------------------------------
  // Date and amount filters
  // ---------------------------------------------------------------------------

  const dateRange = useMemo(
    () => getPeriodRange(selectedPeriod, customStartDate, customEndDate),
    [selectedPeriod, customStartDate, customEndDate],
  );

  const customDateIsInvalid = selectedPeriod === "custom" && dateRange === null;

  const amountIsInvalid =
    (minimumAmount.trim() !== "" &&
      (!Number.isFinite(Number(minimumAmount)) || Number(minimumAmount) < 0)) ||
    (maximumAmount.trim() !== "" &&
      (!Number.isFinite(Number(maximumAmount)) || Number(maximumAmount) < 0)) ||
    (minimumAmount.trim() !== "" &&
      maximumAmount.trim() !== "" &&
      Number(minimumAmount) > Number(maximumAmount));

  const activeAdvancedFilterCount =
    (selectedPeriod !== "all" && selectedPeriod !== "this_month" ? 1 : 0) +
    (selectedCategoryIds.length > 0 ? 1 : 0) +
    (selectedAccountIds.length > 0 ? 1 : 0) +
    (minimumAmount.trim() !== "" || maximumAmount.trim() !== "" ? 1 : 0);

  // ---------------------------------------------------------------------------
  // Filtered transactions
  // ---------------------------------------------------------------------------

  const filteredTransactions = useMemo(
    () =>
      filterAndSortTransactions(workspaceTransactions, {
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
      }),
    [
      workspaceTransactions,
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
    ],
  );

  // ---------------------------------------------------------------------------
  // Summary
  // ---------------------------------------------------------------------------

  const {
    totalIncome,
    totalExpenses,
    totalTransferIn,
    totalTransferOut,
    totalAdjustmentIncrease,
    totalAdjustmentDecrease,
    netBalanceChange,
  } = useMemo(
    () => calculateTransactionTotals(filteredTransactions),
    [filteredTransactions],
  );

  const count = filteredTransactions.length;

  const selectedPeriodLabel = t(
    periods.find((item) => item.value === selectedPeriod)?.labelKey ??
      "transactions.filterModal.periods.all",
  );

  // ---------------------------------------------------------------------------
  // Applied filter chips
  // ---------------------------------------------------------------------------

  const appliedFilters = buildAppliedFilters({
    selectedPeriod,
    periodLabel: selectedPeriodLabel,
    dateRange,
    selectedCategoryIds,
    selectedAccountIds,
    minimumAmount,
    maximumAmount,
    sortBy,
    currency,
    locale: i18n.resolvedLanguage === "id" ? "id-ID" : "en-GB",
    categories,
    accounts: workspaceAccounts,
    t,
    onClearPeriod: () => {
      setSelectedPeriod("all");
      setCustomStartDate("");
      setCustomEndDate("");
    },
    onRemoveCategory: (id) =>
      setSelectedCategoryIds((prev) => prev.filter((item) => item !== id)),
    onRemoveAccount: (id) =>
      setSelectedAccountIds((prev) => prev.filter((item) => item !== id)),
    onClearAmount: () => {
      setMinimumAmount("");
      setMaximumAmount("");
    },
    onClearSort: () => setSortBy("newest"),
  });

  // ---------------------------------------------------------------------------
  // Formatting
  // ---------------------------------------------------------------------------

  const renderSecondaryAmount = (amountMinor: number) => {
    if (!activeConverter) return null;

    const formatted = formatConvertedMoney(
      amountMinor,
      currency,
      activeConverter,
    );

    if (!formatted) return null;

    return <Text style={styles.secondaryAmount}>≈ {formatted}</Text>;
  };

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!activeWorkspaceId) return;

    // Transaction fetching is handled centrally by WorkspaceGate.
    // These remain screen-specific supporting data.
    void fetchTransfers(activeWorkspaceId);
    void fetchConverter(activeWorkspaceId);
  }, [activeWorkspaceId, fetchTransfers, fetchConverter]);

  // ---------------------------------------------------------------------------
  // Filter actions
  // ---------------------------------------------------------------------------

  const clearAllFilters = () => {
    setSearchQuery("");
    setActiveFilter("all");
    setSelectedPeriod("this_month");
    setSelectedCategoryIds([]);
    setSelectedAccountIds([]);
    setCustomStartDate("");
    setCustomEndDate("");
    setMinimumAmount("");
    setMaximumAmount("");
    setSortBy("newest");
  };

  const clearAdvancedFilters = () => {
    setSelectedPeriod("this_month");
    setSelectedCategoryIds([]);
    setSelectedAccountIds([]);
    setCustomStartDate("");
    setCustomEndDate("");
    setMinimumAmount("");
    setMaximumAmount("");
    setSortBy("newest");
  };

  const handleRetry = () => {
    if (!activeWorkspaceId) return;

    // Force bypasses the finance store's cache freshness check.
    void fetchTransactions(activeWorkspaceId, true);
    void fetchTransfers(activeWorkspaceId);
  };

  const getEmptyStateMessage = () => {
    if (
      searchQuery.trim() ||
      activeAdvancedFilterCount > 0 ||
      activeFilter !== "all"
    ) {
      return {
        title: t("transactions.empty.noMatchesTitle"),
        description: t("transactions.empty.noMatchesDescription"),
      };
    }

    return {
      title: t("transactions.empty.noTransactionsTitle"),
      description: t("transactions.empty.noTransactionsDescription"),
    };
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <SafeScreen backgroundColor={colors.background} edges={["top"]}>
      <View style={styles.screen}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          stickyHeaderIndices={[2]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text style={styles.title}>{t("transactions.title")}</Text>
              <Text style={styles.subtitle}>
                {t("transactions.subtitle", {
                  workspace: workspace?.name ?? "your workspace",
                })}
              </Text>
            </View>

            <View
              style={[
                styles.workspaceChip,
                {
                  backgroundColor: accent.accentLight,
                  borderColor: accent.accentLight,
                },
              ]}
            >
              <Text style={styles.workspaceChipFlag}>{flag}</Text>
              <Text
                style={[styles.workspaceChipText, { color: accent.accentDark }]}
              >
                {currency}
              </Text>
            </View>
          </View>

          {/* Summary */}
          <TransactionSummaryCard
            totalIncome={totalIncome}
            totalExpenses={totalExpenses}
            totalTransferIn={totalTransferIn}
            totalTransferOut={totalTransferOut}
            totalAdjustmentIncrease={totalAdjustmentIncrease}
            totalAdjustmentDecrease={totalAdjustmentDecrease}
            netBalanceChange={netBalanceChange}
            currency={currency}
            periodLabel={selectedPeriodLabel}
            renderSecondaryAmount={renderSecondaryAmount}
          />

          {/* Search and filters */}
          <View style={styles.filterArea}>
            <View style={styles.searchRow}>
              <View style={styles.searchInputContainer}>
                <Search size={18} color={colors.textSecondary} />

                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={t("transactions.filters.searchPlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  style={styles.searchInput}
                  returnKeyType="search"
                />

                {searchQuery.length > 0 && (
                  <Pressable
                    onPress={() => setSearchQuery("")}
                    accessibilityRole="button"
                    accessibilityLabel={t("common.clear")}
                  >
                    <X size={17} color={colors.textSecondary} />
                  </Pressable>
                )}
              </View>

              <Pressable
                onPress={() => setIsFilterVisible(true)}
                style={styles.filterIconButton}
                accessibilityRole="button"
                accessibilityLabel={t("transactions.filters.open")}
              >
                <Filter size={19} color={accent.accent} />

                {activeAdvancedFilterCount > 0 && (
                  <View
                    style={[
                      styles.filterBadge,
                      { backgroundColor: accent.accent },
                    ]}
                  >
                    <Text style={styles.filterBadgeText}>
                      {activeAdvancedFilterCount}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>

            <View style={styles.filterRow}>
              {TRANSACTION_FILTERS.map((filter) => {
                const selected = activeFilter === filter.value;

                return (
                  <Pressable
                    key={filter.value}
                    onPress={() => setActiveFilter(filter.value)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.filterButton,
                      selected && {
                        backgroundColor: accent.accent,
                        borderColor: accent.accent,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        selected && styles.filterTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {t(filter.labelKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <AppliedFilterChips
              filters={appliedFilters}
              onClearAll={clearAdvancedFilters}
            />
          </View>

          {/* List header */}
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>
              {t("transactions.activity.title")}
            </Text>
            <Text style={styles.count}>
              {count}{" "}
              {count === 1
                ? t("transactions.activity.transaction")
                : t("transactions.activity.transactions")}
            </Text>
          </View>

          {/* Transaction list */}
          {transactionsLoading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator size="large" color={accent.accent} />
              <Text style={styles.emptyDescription}>
                {t("transactions.loading")}
              </Text>
            </View>
          ) : transactionsError ? (
            <View style={styles.emptyState}>
              <Wallet size={32} color={colors.danger} />
              <Text style={styles.emptyTitle}>
                {t("transactions.error.title")}
              </Text>
              <Text style={styles.emptyDescription}>{transactionsError}</Text>

              <Pressable
                onPress={handleRetry}
                style={[styles.retryButton, { backgroundColor: accent.accent }]}
                accessibilityRole="button"
              >
                <RefreshCw size={16} color={colors.textOnPrimary} />
                <Text style={styles.retryButtonText}>
                  {t("transactions.error.retry")}
                </Text>
              </Pressable>
            </View>
          ) : filteredTransactions.length === 0 ? (
            <View style={styles.emptyState}>
              <Wallet size={32} color={colors.textSecondary} />

              <Text style={styles.emptyTitle}>
                {getEmptyStateMessage().title}
              </Text>

              <Text style={styles.emptyDescription}>
                {getEmptyStateMessage().description}
              </Text>

              {(searchQuery.trim() ||
                activeAdvancedFilterCount > 0 ||
                activeFilter !== "all") && (
                <Pressable onPress={clearAllFilters} style={styles.clearButton}>
                  <Text
                    style={[styles.clearButtonText, { color: accent.accent }]}
                  >
                    {t("transactions.filters.clear")}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            <View style={styles.transactionCard}>
              <TransactionList
                transactions={filteredTransactions}
                accounts={workspaceAccounts}
                primaryCurrency={currency}
                converter={activeConverter}
                onTransactionPress={(item) =>
                  router.push({
                    pathname: "/transactions/[id]",
                    params: { id: item.id },
                  })
                }
              />
            </View>
          )}
        </ScrollView>

        {/* Floating add button */}
        <Pressable
          onPress={() => router.push("/transactions/new")}
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: pressed ? accent.accentDark : accent.accent,
              shadowColor: accent.accent,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t("transactions.accessibility.add")}
        >
          <Plus size={26} color={colors.textOnPrimary} />
        </Pressable>
      </View>

      {/* Filter modal */}
      <TransactionFilterModal
        visible={isFilterVisible}
        onClose={() => setIsFilterVisible(false)}
        onApply={() => setIsFilterVisible(false)}
        onClear={clearAllFilters}
        activeFilter={activeFilter}
        categories={activeCategories}
        accounts={workspaceAccounts}
        currency={currency}
        transactionCount={count}
        selectedPeriod={selectedPeriod}
        onPeriodChange={setSelectedPeriod}
        selectedCategoryIds={selectedCategoryIds}
        onCategoryChange={setSelectedCategoryIds}
        selectedAccountIds={selectedAccountIds}
        onAccountChange={setSelectedAccountIds}
        customStartDate={customStartDate}
        onStartDateChange={setCustomStartDate}
        customEndDate={customEndDate}
        onEndDateChange={setCustomEndDate}
        minimumAmount={minimumAmount}
        onMinimumAmountChange={setMinimumAmount}
        maximumAmount={maximumAmount}
        onMaximumAmountChange={setMaximumAmount}
        sortBy={sortBy}
        onSortChange={setSortBy}
        customDateIsInvalid={customDateIsInvalid}
        amountIsInvalid={amountIsInvalid}
      />
    </SafeScreen>
  );
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                      */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  content: {
    padding: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: 96,
    gap: spacing.lg,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },

  headerText: {
    flex: 1,
  },

  title: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    marginTop: spacing.xs,
  },

  workspaceChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },

  workspaceChipFlag: {
    fontSize: 16,
  },

  workspaceChipText: {
    color: colors.primary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.semibold,
  },

  secondaryAmount: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    marginTop: 2,
  },

  filterArea: {
    backgroundColor: colors.background,
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },

  searchRow: {
    flexDirection: "row",
    marginBottom: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
  },

  searchInputContainer: {
    flex: 1,
    minWidth: 0,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },

  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: typography.size.sm,
    paddingVertical: 0,
  },

  filterIconButton: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    position: "relative",
  },

  filterBadge: {
    position: "absolute",
    top: -5,
    right: -5,
    width: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  filterBadgeText: {
    color: colors.textOnPrimary,
    fontSize: 10,
    fontFamily: fonts.body.bold,
  },

  filterRow: {
    marginBottom: spacing.sm,
    flexDirection: "row",
    gap: spacing.sm,
  },

  filterButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },

  filterText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
  },

  filterTextActive: {
    color: colors.textOnPrimary,
  },

  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontFamily: fonts.body.bold,
  },

  count: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },

  transactionCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },

  emptyState: {
    padding: spacing.xxxl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    gap: spacing.sm,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    textAlign: "center",
  },

  emptyDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    textAlign: "center",
  },

  retryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },

  retryButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  clearButton: {
    marginTop: spacing.sm,
    padding: spacing.sm,
  },

  clearButtonText: {
    color: colors.primary,
    fontFamily: fonts.body.semibold,
    fontSize: typography.size.sm,
  },

  fab: {
    position: "absolute",
    right: spacing.lg,
    bottom: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    shadowColor: "#202824",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
