import { useEffect, useMemo, useState } from "react";

import { useRouter } from "expo-router";
import {
  Check,
  ChevronDown,
  CircleDollarSign,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type TextStyle,
  View,
} from "react-native";

// Components
import { OverviewCard } from "@/components/home/overview-card";
import SectionHeading from "@/components/home/section-heading";
import { SafeScreen } from "@/components/layout/safe-screen";
import { TransactionList } from "@/components/transactions/transaction-list";
import { AppIcon } from "@/components/ui/app-icon";
import { BottomSheetModal } from "@/components/ui/bottom-modal";
import { FadeSlideIn } from "@/components/ui/fade-slide-in";

// Constants
import {
  colors,
  fonts,
  getWorkspaceAccent,
  radius,
  spacing,
  typography,
} from "@/constants/theme";

// Hooks
import { useAnimatedColor } from "@/hooks/use-animated-color";

// Libraries
import {
  formatMoney,
  getAccountBalance,
  getWorkspaceBalance,
} from "@/lib/finance/calculations";
import { formatConvertedMoney } from "@/lib/finance/currency-converter";
import { feedback } from "@/lib/helper/feedback";
import { formatAccountType } from "@/lib/helper/format-account-type";
import { getCountryFlag } from "@/lib/helper/get-country-flag";
import { getInitials } from "@/lib/helper/get-initials";

// Stores
import { useAuthStore } from "@/stores/use-auth-store";
import { useBudgetStore } from "@/stores/use-budget-store";
import { useCategoryStore } from "@/stores/use-category-store";
import { useCurrencyConverterStore } from "@/stores/use-currency-converter-store";
import { useFinanceStore } from "@/stores/use-finance-store";
import { useProfileStore } from "@/stores/use-profile-store";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

export default function HomeScreen() {
  // ---------------------------------------------------------------------------
  // Navigation and translation
  // ---------------------------------------------------------------------------

  const router = useRouter();
  const { t } = useTranslation();

  // ---------------------------------------------------------------------------
  // Local state
  // ---------------------------------------------------------------------------

  const [workspaceSheetVisible, setWorkspaceSheetVisible] = useState(false);

  // ---------------------------------------------------------------------------
  // Store selectors
  // ---------------------------------------------------------------------------

  // Workspace
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const setActiveWorkspace = useWorkspaceStore(
    (state) => state.setActiveWorkspace,
  );
  const removeWorkspace = useWorkspaceStore((state) => state.removeWorkspace);

  // Finance
  const accounts = useFinanceStore((state) => state.accounts);
  const transactions = useFinanceStore((state) => state.transactions);

  // Profile
  const profile = useProfileStore((state) => state.profile);
  const user = useAuthStore((state) => state.user);

  // Currency converter
  const converter = useCurrencyConverterStore((state) => state.converter);
  const loadedConverterWorkspaceId = useCurrencyConverterStore(
    (state) => state.loadedWorkspaceId,
  );
  const fetchConverter = useCurrencyConverterStore(
    (state) => state.fetchConverter,
  );

  // Budget
  const budgetOverview = useBudgetStore((state) => state.overview);
  const budgetLoading = useBudgetStore((state) => state.loading);
  const budgetError = useBudgetStore((state) => state.error);
  const loadedBudgetWorkspaceId = useBudgetStore(
    (state) => state.loadedWorkspaceId,
  );
  const loadedBudgetMonth = useBudgetStore((state) => state.loadedBudgetMonth);
  const fetchBudgetOverview = useBudgetStore(
    (state) => state.fetchBudgetOverview,
  );

  // Categories
  const categories = useCategoryStore((state) => state.categories);
  const categoriesLoading = useCategoryStore(
    (state) => state.categoriesLoading,
  );
  const fetchCategories = useCategoryStore((state) => state.fetchCategories);

  // ---------------------------------------------------------------------------
  // Workspace information
  // ---------------------------------------------------------------------------

  const workspace = workspaces.find((item) => item.id === activeWorkspaceId);

  const currency = workspace?.currency_code ?? "MYR";
  const initials = getInitials(profile?.full_name || user?.email);

  const accent = getWorkspaceAccent(workspace?.id, workspace?.country_code);

  const heroColor = useAnimatedColor(accent.accent);

  const activeConverter =
    loadedConverterWorkspaceId === activeWorkspaceId ? converter : null;

  // ---------------------------------------------------------------------------
  // Date information
  // ---------------------------------------------------------------------------

  const currentDate = new Date();

  const currentMonthPrefix = [
    currentDate.getFullYear(),
    String(currentDate.getMonth() + 1).padStart(2, "0"),
  ].join("-");

  const currentBudgetMonth = `${currentMonthPrefix}-01`;

  const greeting =
    currentDate.getHours() < 12
      ? t("home.greeting.morning")
      : currentDate.getHours() < 18
        ? t("home.greeting.afternoon")
        : t("home.greeting.evening");

  // ---------------------------------------------------------------------------
  // Workspace-scoped finance data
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

  const visibleAccounts = workspaceAccounts.slice(0, 3);

  const totalBalanceMinor = useMemo(
    () =>
      activeWorkspaceId
        ? getWorkspaceBalance(
            activeWorkspaceId,
            workspaceAccounts,
            workspaceTransactions,
          )
        : 0,
    [activeWorkspaceId, workspaceAccounts, workspaceTransactions],
  );

  // ---------------------------------------------------------------------------
  // Monthly cash flow
  // ---------------------------------------------------------------------------

  const monthlyCashFlow = useMemo(() => {
    const stats = {
      income: 0,
      expenses: 0,
      transferIn: 0,
      transferOut: 0,
      adjustmentIncrease: 0,
      adjustmentDecrease: 0,
    };

    for (const item of workspaceTransactions) {
      if (!item.date.startsWith(currentMonthPrefix)) continue;

      switch (item.type) {
        case "income":
          stats.income += item.amountMinor;
          break;

        case "expense":
          stats.expenses += item.amountMinor;
          break;

        case "transfer_in":
          stats.transferIn += item.amountMinor;
          break;

        case "transfer_out":
          stats.transferOut += item.amountMinor;
          break;

        case "balance_adjustment":
          if (item.adjustmentDirection === "increase") {
            stats.adjustmentIncrease += item.amountMinor;
          } else if (item.adjustmentDirection === "decrease") {
            stats.adjustmentDecrease += item.amountMinor;
          }
          break;
      }
    }

    return stats;
  }, [workspaceTransactions, currentMonthPrefix]);

  const monthlyNetBalanceChange =
    monthlyCashFlow.income -
    monthlyCashFlow.expenses +
    monthlyCashFlow.transferIn -
    monthlyCashFlow.transferOut +
    monthlyCashFlow.adjustmentIncrease -
    monthlyCashFlow.adjustmentDecrease;

  // ---------------------------------------------------------------------------
  // Budget data
  // ---------------------------------------------------------------------------

  const hasCurrentBudget =
    budgetOverview !== null &&
    loadedBudgetWorkspaceId === activeWorkspaceId &&
    loadedBudgetMonth === currentBudgetMonth;

  const monthlyBudgetLimit = hasCurrentBudget
    ? budgetOverview.budget.amountLimit
    : 0;

  const monthlyBudgetSpent = hasCurrentBudget ? budgetOverview.amountSpent : 0;

  const monthlyBudgetRemaining = hasCurrentBudget
    ? budgetOverview.remainingAmount
    : 0;

  const budgetUsagePercentage =
    monthlyBudgetLimit > 0
      ? Math.round((monthlyBudgetSpent / monthlyBudgetLimit) * 100)
      : 0;

  const budgetStatus =
    budgetUsagePercentage >= 100
      ? "over"
      : budgetUsagePercentage >= 80
        ? "warning"
        : "normal";

  const budgetStatusColor =
    budgetStatus === "over"
      ? colors.danger
      : budgetStatus === "warning"
        ? colors.warning
        : accent.accent;

  const budgetStatusBackground =
    budgetStatus === "over"
      ? colors.dangerLight
      : budgetStatus === "warning"
        ? colors.warningLight
        : accent.accentLight;

  // ---------------------------------------------------------------------------
  // Recent transactions
  // ---------------------------------------------------------------------------

  const recentTransactions = useMemo(
    () =>
      workspaceTransactions
        .slice()
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            b.createdAt.localeCompare(a.createdAt),
        )
        .slice(0, 3),
    [workspaceTransactions],
  );

  // ---------------------------------------------------------------------------
  // Formatting helpers
  // ---------------------------------------------------------------------------

  const formatCurrency = (amountMinor: number) =>
    formatMoney(amountMinor, currency);

  const renderSecondaryAmount = (
    amountMinor: number,
    textStyle: TextStyle = styles.secondaryAmount,
  ) => {
    const formatted = formatConvertedMoney(
      amountMinor,
      currency,
      activeConverter,
    );

    if (!formatted) return null;

    return <Text style={textStyle}>≈ {formatted}</Text>;
  };

  // ---------------------------------------------------------------------------
  // Event handlers
  // ---------------------------------------------------------------------------

  function handleDeleteWorkspace(id: string, name: string) {
    feedback.alert(
      t("home.alerts.deleteWorkspaceTitle"),
      t("home.alerts.deleteWorkspaceMessage", { name }),
      [
        {
          text: t("home.alerts.cancel"),
          style: "cancel",
        },
        {
          text: t("home.alerts.delete"),
          style: "destructive",
          onPress: async () => {
            try {
              await removeWorkspace(id);
            } catch (error) {
              console.error("Failed to delete workspace:", error);

              feedback.alert(
                t("home.alerts.deleteFailedTitle"),
                t("home.alerts.deleteFailedMessage"),
              );
            }
          },
        },
      ],
      { cancelable: true },
    );
  }

  // ---------------------------------------------------------------------------
  // Effects
  // ---------------------------------------------------------------------------

  useEffect(() => {
    if (!activeWorkspaceId) return;

    void fetchConverter(activeWorkspaceId);
  }, [activeWorkspaceId, fetchConverter]);

  useEffect(() => {
    if (!activeWorkspaceId) return;

    void fetchBudgetOverview(activeWorkspaceId, currentBudgetMonth);
  }, [activeWorkspaceId, currentBudgetMonth, fetchBudgetOverview]);

  useEffect(() => {
    if (categories.length === 0 && !categoriesLoading) {
      void fetchCategories();
    }
  }, [categories.length, categoriesLoading, fetchCategories]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <SafeScreen backgroundColor={colors.background} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header ------------------------------------------------------------- */}

        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.greeting}>{greeting} 👋</Text>
            <Text style={styles.subtitle}>{t("home.subtitle")}</Text>
          </View>

          <Pressable
            style={[styles.avatar, { backgroundColor: accent.accentLight }]}
            accessibilityRole="button"
            accessibilityLabel={t("home.accessibility.openProfile")}
            onPress={() => router.push("/(tabs)/settings")}
          >
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={[styles.avatarText, { color: accent.accentDark }]}>
                {initials}
              </Text>
            )}
          </Pressable>
        </View>

        {/* Workspace selector ------------------------------------------------- */}

        <View style={styles.workspaceContainer}>
          <Pressable
            style={styles.workspaceSelector}
            accessibilityRole="button"
            accessibilityLabel={t("home.accessibility.selectWorkspace", {
              name: workspace?.name ?? t("home.workspaceFallback"),
            })}
            accessibilityHint={t("home.accessibility.selectWorkspaceHint")}
            onPress={() => setWorkspaceSheetVisible(true)}
          >
            <Text style={styles.workspaceFlag}>
              {getCountryFlag(workspace?.country_code ?? "")}
            </Text>

            <View style={styles.workspaceInfo}>
              <Text style={styles.workspaceLabel}>{t("home.workspace")}</Text>
              <Text style={styles.workspaceName} numberOfLines={1}>
                {workspace?.name ?? t("home.workspaceFallback")}
              </Text>
            </View>

            <View
              style={[
                styles.currencyChip,
                { backgroundColor: accent.accentLight },
              ]}
            >
              <Text
                style={[styles.currencyChipText, { color: accent.accentDark }]}
              >
                {currency}
              </Text>
            </View>

            <ChevronDown size={20} color={colors.textSecondary} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.currencyButton,
              pressed && { backgroundColor: accent.accentLight },
            ]}
            accessibilityRole="button"
            accessibilityLabel={t("home.accessibility.convertCurrency")}
            accessibilityHint={t("home.accessibility.convertCurrencyHint")}
            onPress={() => router.push("/currency-converter")}
          >
            <CircleDollarSign size={22} color={accent.accent} />
          </Pressable>
        </View>

        {/* Overview ----------------------------------------------------------- */}

        <OverviewCard
          heroColor={heroColor}
          workspaceId={activeWorkspaceId}
          countryCode={workspace?.country_code}
          currency={currency}
          totalBalanceMinor={totalBalanceMinor}
          monthStats={monthlyCashFlow}
          netBalanceChangeMinor={monthlyNetBalanceChange}
          formatCurrency={formatCurrency}
          renderSecondaryAmount={renderSecondaryAmount}
        />

        <FadeSlideIn style={styles.sections} triggerKey={activeWorkspaceId}>
          {/* Accounts ---------------------------------------------------------- */}

          <SectionHeading
            title={t("home.accounts.title")}
            action={
              workspaceAccounts.length > 0
                ? t("home.accounts.viewAll", {
                    count: workspaceAccounts.length,
                  })
                : undefined
            }
            onPress={() => router.push("/accounts/list")}
          />

          <View style={styles.listCard}>
            {workspaceAccounts.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>
                  {t("home.accounts.emptyTitle")}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {t("home.accounts.emptyDescription")}
                </Text>
              </View>
            ) : (
              visibleAccounts.map((account, index) => {
                const accountBalance = getAccountBalance(
                  account,
                  workspaceTransactions,
                );

                return (
                  <View key={account.id}>
                    {index > 0 && <View style={styles.divider} />}

                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: "/accounts/[id]/edit",
                          params: { id: account.id },
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={`${account.name}, ${formatAccountType(account.type, t)}, ${formatCurrency(accountBalance)}`}
                      style={({ pressed }) => [
                        styles.accountRow,
                        pressed && styles.accountRowPressed,
                      ]}
                    >
                      <AppIcon
                        name={account.icon ?? "wallet"}
                        color={account.color ?? accent.accent}
                        size={44}
                        iconSize={21}
                        background
                      />

                      <View style={styles.rowDetails}>
                        <Text style={styles.rowTitle} numberOfLines={1}>
                          {account.name}
                        </Text>
                        <Text style={styles.rowCaption}>
                          {formatAccountType(account.type, t)}
                        </Text>
                      </View>

                      <View style={styles.rowAmountContainer}>
                        <Text style={styles.rowAmount}>
                          {formatCurrency(accountBalance)}
                        </Text>
                        {renderSecondaryAmount(
                          accountBalance,
                          styles.secondaryAmount,
                        )}
                      </View>
                    </Pressable>
                  </View>
                );
              })
            )}

            <Pressable
              style={styles.accountAddButton}
              accessibilityRole="button"
              onPress={() => router.push("/accounts/new")}
            >
              <Plus size={18} color={accent.accent} />
              <Text
                style={[styles.accountAddButtonText, { color: accent.accent }]}
              >
                {t("home.accounts.add")}
              </Text>
            </Pressable>
          </View>

          {/* Monthly budget ---------------------------------------------------- */}

          <SectionHeading
            title={t("home.budget.title")}
            action={hasCurrentBudget ? t("home.budget.view") : undefined}
            onPress={() => router.push("/(tabs)/budget")}
          />

          <View style={styles.card}>
            {budgetLoading && !hasCurrentBudget ? (
              <Text style={styles.cardCaption}>{t("home.budget.loading")}</Text>
            ) : budgetError && !hasCurrentBudget ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>
                  {t("home.budget.unableToLoad")}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {t("home.budget.tryAgain")}
                </Text>

                <Pressable
                  style={[
                    styles.smallButton,
                    { backgroundColor: accent.accent },
                  ]}
                  accessibilityRole="button"
                  onPress={() => {
                    if (activeWorkspaceId) {
                      void fetchBudgetOverview(
                        activeWorkspaceId,
                        currentBudgetMonth,
                        true,
                      );
                    }
                  }}
                >
                  <Text style={styles.smallButtonText}>
                    {t("home.budget.retry")}
                  </Text>
                </Pressable>
              </View>
            ) : !hasCurrentBudget ? (
              <View style={styles.emptyState}>
                <Wallet size={28} color={accent.accent} />
                <Text style={styles.emptyTitle}>
                  {t("home.budget.noBudget")}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {t("home.budget.createDescription")}
                </Text>

                <Pressable
                  style={[
                    styles.smallButton,
                    { backgroundColor: accent.accent },
                  ]}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: "/budget/new",
                      params: { month: currentBudgetMonth },
                    })
                  }
                >
                  <Plus size={17} color={colors.textOnPrimary} />
                  <Text style={styles.smallButtonText}>
                    {t("home.budget.create")}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {budgetError && (
                  <View style={styles.emptyState} accessibilityRole="alert">
                    <Text style={styles.emptySubtitle}>
                      {t("budget.screen.states.refreshError")}
                    </Text>
                    <Pressable
                      style={[
                        styles.smallButton,
                        { backgroundColor: accent.accent },
                      ]}
                      accessibilityRole="button"
                      onPress={() => {
                        if (activeWorkspaceId) {
                          void fetchBudgetOverview(
                            activeWorkspaceId,
                            currentBudgetMonth,
                            true,
                          );
                        }
                      }}
                    >
                      <Text style={styles.smallButtonText}>
                        {t("home.budget.retry")}
                      </Text>
                    </Pressable>
                  </View>
                )}
                <View style={styles.budgetTopRow}>
                  <View style={styles.budgetTopText}>
                    <Text style={styles.cardEyebrow}>
                      {t("home.budget.totalSpent")}
                    </Text>

                    <Text style={styles.spentAmount}>
                      {formatCurrency(monthlyBudgetSpent)}
                    </Text>

                    {renderSecondaryAmount(monthlyBudgetSpent)}
                  </View>

                  <View
                    style={[
                      styles.budgetBadge,
                      { backgroundColor: budgetStatusBackground },
                    ]}
                  >
                    <Text
                      style={[
                        styles.budgetBadgeText,
                        { color: budgetStatusColor },
                      ]}
                    >
                      {t("home.budget.used", {
                        percentage: budgetUsagePercentage,
                      })}
                    </Text>
                  </View>
                </View>

                <View style={styles.progressWrap}>
                  <View
                    style={styles.progressTrack}
                    accessibilityRole="progressbar"
                    accessibilityValue={{
                      min: 0,
                      max: 100,
                      now: Math.min(budgetUsagePercentage, 100),
                    }}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(budgetUsagePercentage, 100)}%`,
                          backgroundColor: budgetStatusColor,
                        },
                      ]}
                    />
                  </View>

                  <View
                    pointerEvents="none"
                    style={[
                      styles.progressPin,
                      {
                        left: `${Math.min(budgetUsagePercentage, 100)}%`,
                        borderColor: budgetStatusColor,
                      },
                    ]}
                  />
                </View>

                <View style={styles.budgetBottomRow}>
                  <View>
                    <Text style={styles.cardCaption}>
                      {t("home.budget.monthlyLimit")}
                    </Text>
                    <Text style={styles.budgetValue}>
                      {formatCurrency(monthlyBudgetLimit)}
                    </Text>
                    {renderSecondaryAmount(monthlyBudgetLimit)}
                  </View>

                  <View style={styles.alignEnd}>
                    <Text style={styles.cardCaption}>
                      {monthlyBudgetRemaining < 0
                        ? t("home.budget.overBudget")
                        : t("home.budget.remaining")}
                    </Text>
                    <Text
                      style={[
                        styles.budgetValue,
                        {
                          color:
                            monthlyBudgetRemaining < 0
                              ? colors.danger
                              : accent.accentDark,
                        },
                      ]}
                    >
                      {formatCurrency(Math.abs(monthlyBudgetRemaining))}
                    </Text>
                    {renderSecondaryAmount(Math.abs(monthlyBudgetRemaining))}
                  </View>
                </View>

                {budgetStatus !== "normal" && (
                  <View
                    style={[
                      styles.statusBanner,
                      { backgroundColor: budgetStatusBackground },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBannerText,
                        { color: budgetStatusColor },
                      ]}
                    >
                      {budgetStatus === "warning"
                        ? t("home.budget.warningMessage")
                        : t("home.budget.overMessage")}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>

          {/* Recent transactions ---------------------------------------------- */}

          <SectionHeading
            title={t("home.recentTransactions.title")}
            action={t("home.recentTransactions.seeAll")}
            onPress={() => router.push("/transactions")}
          />

          <View style={styles.listCard}>
            {recentTransactions.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptySubtitle}>
                  {t("home.recentTransactions.empty")}
                </Text>
              </View>
            ) : (
              <TransactionList
                transactions={recentTransactions}
                accounts={workspaceAccounts}
                primaryCurrency={currency}
                converter={activeConverter}
                showDate
                onTransactionPress={(item) =>
                  router.push({
                    pathname: "/transactions/[id]",
                    params: { id: item.id },
                  })
                }
              />
            )}
          </View>

          {/* Footer ------------------------------------------------------------ */}

          <Text style={styles.footerNote}>{t("home.footerNote")}</Text>
        </FadeSlideIn>

        {/* Workspace sheet ---------------------------------------------------- */}

        <BottomSheetModal
          visible={workspaceSheetVisible}
          onClose={() => setWorkspaceSheetVisible(false)}
          title={t("home.workspaceSheet.title")}
          subtitle={t("home.workspaceSheet.subtitle")}
        >
          {workspaces.map((item) => {
            const isActive = item.id === activeWorkspaceId;

            const itemAccent = getWorkspaceAccent(item.id, item.country_code);

            return (
              <View
                key={item.id}
                style={[
                  styles.workspaceOption,
                  isActive && [
                    styles.workspaceOptionActive,
                    {
                      borderColor: itemAccent.accent,
                      backgroundColor: itemAccent.accentLight,
                    },
                  ],
                ]}
              >
                <Pressable
                  style={styles.workspaceOptionContent}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={`${item.name}, ${item.currency_code}${
                    isActive
                      ? `, ${t("home.workspaceSheet.currentlySelected")}`
                      : ""
                  }`}
                  onPress={() => {
                    setActiveWorkspace(item.id);
                    setWorkspaceSheetVisible(false);
                  }}
                >
                  <View
                    style={[
                      styles.workspaceOptionFlag,
                      {
                        backgroundColor: isActive
                          ? colors.surface
                          : itemAccent.accentLight,
                      },
                    ]}
                  >
                    <Text style={styles.workspaceOptionFlagText}>
                      {getCountryFlag(item.country_code ?? "")}
                    </Text>
                  </View>

                  <View style={styles.rowDetails}>
                    <Text style={styles.workspaceOptionName}>{item.name}</Text>
                    <Text style={styles.rowCaption}>{item.currency_code}</Text>
                  </View>

                  {isActive && <Check size={20} color={itemAccent.accent} />}
                </Pressable>

                <View style={styles.workspaceActions}>
                  <Pressable
                    style={styles.workspaceActionButton}
                    accessibilityRole="button"
                    accessibilityLabel={t("home.workspaceSheet.edit", {
                      name: item.name,
                    })}
                    hitSlop={6}
                    onPress={() => {
                      setWorkspaceSheetVisible(false);
                      router.push({
                        pathname: "/workspaces/edit",
                        params: { id: item.id },
                      });
                    }}
                  >
                    <Pencil size={17} color={colors.textSecondary} />
                  </Pressable>

                  <Pressable
                    style={styles.workspaceActionButton}
                    accessibilityRole="button"
                    accessibilityLabel={t("home.workspaceSheet.delete", {
                      name: item.name,
                    })}
                    hitSlop={6}
                    onPress={() => handleDeleteWorkspace(item.id, item.name)}
                  >
                    <Trash2 size={17} color={colors.danger} />
                  </Pressable>
                </View>
              </View>
            );
          })}

          <Pressable
            style={[styles.addWorkspaceButton, { borderColor: accent.accent }]}
            accessibilityRole="button"
            onPress={() => {
              setWorkspaceSheetVisible(false);
              router.push("/workspaces/new");
            }}
          >
            <Plus size={20} color={accent.accentDark} />
            <Text style={[styles.addWorkspaceButtonText, { color: accent.accentDark }]}>
              {t("home.workspaceSheet.add")}
            </Text>
          </Pressable>
        </BottomSheetModal>
      </ScrollView>
    </SafeScreen>
  );
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                      */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({

  content: {
    padding: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },

  sections: {
    gap: spacing.lg,
  },

  /* Header */
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },

  headerText: {
    flex: 1,
  },

  greeting: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    marginTop: spacing.xs,
  },

  avatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: radius.full,
  },

  avatarText: {
    color: colors.primary,
    fontSize: typography.size.lg,
    fontFamily: fonts.body.bold,
  },

  /* Workspace selector */
  workspaceContainer: {
    flexDirection: "row",
    gap: spacing.md,
  },

  workspaceSelector: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },

  currencyButton: {
    width: 56,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },

  workspaceFlag: {
    fontSize: 28,
  },

  workspaceInfo: {
    flex: 1,
    gap: 2,
  },

  workspaceLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
    letterSpacing: 0.8,
  },

  workspaceName: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  currencyChip: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },

  currencyChipText: {
    color: colors.primary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  /* Cards */
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
  },

  listCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
  },

  cardCaption: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },

  cardEyebrow: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
    letterSpacing: 0.6,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  secondaryAmount: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    marginTop: 2,
  },

  alignEnd: {
    alignItems: "flex-end",
  },

  /* Accounts */
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },

  accountRowPressed: {
    backgroundColor: colors.background,
  },

  rowDetails: {
    flex: 1,
    gap: 2,
  },

  rowTitle: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  rowCaption: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },

  rowAmountContainer: {
    alignItems: "flex-end",
  },

  rowAmount: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  accountAddButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  accountAddButtonText: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  /* Budget */
  budgetTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  budgetTopText: {
    flex: 1,
  },

  spentAmount: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
    marginTop: spacing.xs,
  },

  budgetBadge: {
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },

  budgetBadgeText: {
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  progressWrap: {
    height: 16,
    justifyContent: "center",
  },

  progressPin: {
    position: "absolute",
    top: 0,
    width: 16,
    height: 16,
    marginLeft: -8,
    borderRadius: radius.full,
    borderWidth: 3,
    backgroundColor: colors.surface,
  },

  progressTrack: {
    height: 8,
    backgroundColor: colors.border,
    borderRadius: radius.full,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: radius.full,
  },

  budgetBottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.md,
  },

  budgetValue: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    marginTop: spacing.xs,
  },

  statusBanner: {
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },

  statusBannerText: {
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
  },

  /* Empty states and small buttons */
  emptyState: {
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.xs,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    textAlign: "center",
  },

  emptySubtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    textAlign: "center",
  },

  smallButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    marginTop: spacing.sm,
  },

  smallButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  footerNote: {
    color: colors.textSecondary,
    textAlign: "center",
    fontSize: typography.size.xs,
    marginTop: spacing.xs,
  },

  /* Workspace sheet */
  workspaceOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },

  workspaceOptionActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },

  workspaceOptionContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  workspaceOptionFlag: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },

  workspaceOptionFlagText: {
    fontSize: 24,
  },

  workspaceOptionName: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  workspaceActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingLeft: spacing.sm,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },

  workspaceActionButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
  },

  addWorkspaceButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    minHeight: 52,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: "dashed",
    backgroundColor: colors.surface,
    marginTop: spacing.xs,
  },

  addWorkspaceButtonText: {
    color: colors.primary,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
});
