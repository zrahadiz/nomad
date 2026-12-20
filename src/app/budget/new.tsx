import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";

import { useRouter } from "expo-router";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  ChevronDown,
  Plus,
  Trash2,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { CategorySelectionModal } from "@/components/budgets/category-selection-modal";
import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import { AmountInput } from "@/components/forms/amount-input";
import { SafeScreen } from "@/components/layout/safe-screen";
import { AppIcon } from "@/components/ui/app-icon";
import { MonthYearPicker } from "@/components/ui/month-year-picker";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { normalizeBudgetMonth } from "@/lib/finance/budget";
import {
  formatMinorToInput,
  getCurrencyDecimalDigits,
  parseAmountToMinor,
} from "@/lib/finance/currency";
import { isValidCurrencyAmountInput } from "@/lib/finance/currency-input";
import { formatMonthLabel, getCurrentMonth } from "@/lib/helper/date";
import { feedback } from "@/lib/helper/feedback";

import { useBudgetStore } from "@/stores/use-budget-store";
import { useCategoryStore } from "@/stores/use-category-store";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

import type { monthlyBudget } from "@/types/budget";
import type { financialCategory } from "@/types/finances";

type FormErrors = {
  amount?: string;
  month?: string;
};

type FieldAnchor = "amount" | "month" | "categories";

type categoryBudgetDraft = {
  categoryId: string;
  amount: string;
};

export default function CreateBudgetScreen() {
  return (
    <WorkspaceGate>
      <CreateBudgetContent />
    </WorkspaceGate>
  );
}

function CreateBudgetContent() {
  const router = useRouter();
  const { t, i18n } = useTranslation();

  const locale = i18n.language?.startsWith("id") ? "id-ID" : "en";

  const [budgetMonth, setBudgetMonth] = useState(getCurrentMonth());
  const [overallAmount, setOverallAmount] = useState("");
  const [categoryDrafts, setCategoryDrafts] = useState<categoryBudgetDraft[]>(
    [],
  );
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});
  const [categoryErrors, setCategoryErrors] = useState<Record<string, string>>(
    {},
  );

  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const fieldY = useRef<Partial<Record<FieldAnchor, number>>>({});

  const accent = useWorkspaceAccent();

  const clearError = (key: keyof FormErrors) => {
    setErrors((current) => {
      if (!current[key]) return current;

      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const clearCategoryError = (categoryId: string) => {
    setCategoryErrors((current) => {
      if (!current[categoryId]) return current;

      const next = { ...current };
      delete next[categoryId];
      return next;
    });
  };

  const trackAnchor = (anchor: FieldAnchor) => (event: LayoutChangeEvent) => {
    fieldY.current[anchor] = event.nativeEvent.layout.y;
  };

  const scrollToAnchor = (anchor: FieldAnchor) => {
    const y = fieldY.current[anchor];
    if (y === undefined) return;

    scrollRef.current?.scrollTo({
      y: Math.max(0, y - spacing.lg),
      animated: true,
    });
  };

  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const workspaces = useWorkspaceStore((state) => state.workspaces);

  const createBudget = useBudgetStore((state) => state.createBudget);
  const fetchBudgetOverview = useBudgetStore(
    (state) => state.fetchBudgetOverview,
  );
  const createBudgetCategory = useBudgetStore(
    (state) => state.createBudgetCategory,
  );
  const deleteBudgetCategory = useBudgetStore(
    (state) => state.deleteBudgetCategory,
  );
  const deleteBudget = useBudgetStore((state) => state.deleteBudget);

  const categories = useCategoryStore((state) => state.categories);
  const categoriesLoading = useCategoryStore(
    (state) => state.categoriesLoading,
  );
  const categoriesError = useCategoryStore((state) => state.categoriesError);
  const fetchCategories = useCategoryStore((state) => state.fetchCategories);

  const activeWorkspace = workspaces.find(
    (workspace) => workspace.id === activeWorkspaceId,
  );
  const currencyCode = activeWorkspace?.currency_code ?? "MYR";

  const expenseCategories = useMemo(
    () =>
      categories.filter(
        (category) => category.type === "expense" && !category.isArchived,
      ),
    [categories],
  );

  const selectedCategoryIds = useMemo(
    () => new Set(categoryDrafts.map((item) => item.categoryId)),
    [categoryDrafts],
  );

  const availableCategories = expenseCategories.filter(
    (category) => !selectedCategoryIds.has(category.id),
  );

  const overallAmountMinor = parseAmountToMinor(overallAmount, currencyCode);

  const categoryAmounts = categoryDrafts.map((item) =>
    parseAmountToMinor(item.amount, currencyCode),
  );

  const categoryTotalMinor = categoryAmounts.reduce<number>(
    (total, amount) => total + (amount ?? 0),
    0,
  );

  const exceedsOverallLimit =
    overallAmountMinor !== null && categoryTotalMinor > overallAmountMinor;

  const saveDisabled = saving || !activeWorkspaceId;

  const amountPlaceholder =
    getCurrencyDecimalDigits(currencyCode) === 0 ? "0" : "0.00";

  const allocationRatio =
    overallAmountMinor !== null && overallAmountMinor > 0
      ? Math.min(categoryTotalMinor / overallAmountMinor, 1)
      : 0;

  const showAddRow =
    !categoriesLoading && !categoriesError && availableCategories.length > 0;

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const handleOverallAmountChange = (value: string) => {
    if (isValidCurrencyAmountInput(value, currencyCode)) {
      setOverallAmount(value);
      clearError("amount");
    }
  };

  const handleCategoryAmountChange = (categoryId: string, value: string) => {
    if (!isValidCurrencyAmountInput(value, currencyCode)) return;

    setCategoryDrafts((current) =>
      current.map((item) =>
        item.categoryId === categoryId ? { ...item, amount: value } : item,
      ),
    );
    clearCategoryError(categoryId);
  };

  const handleAddCategory = (category: financialCategory) => {
    setCategoryDrafts((current) => [
      ...current,
      { categoryId: category.id, amount: "" },
    ]);
    setCategoryModalVisible(false);
  };

  const handleRemoveCategory = (categoryId: string) => {
    setCategoryDrafts((current) =>
      current.filter((item) => item.categoryId !== categoryId),
    );
    clearCategoryError(categoryId);
  };

  const getCategory = (categoryId: string) =>
    expenseCategories.find((category) => category.id === categoryId);

  const handleSave = async () => {
    if (!activeWorkspaceId) {
      feedback.alert(
        t("budget.create.alerts.noWorkspaceTitle"),
        t("budget.create.alerts.noWorkspaceMessage"),
        undefined,
        { tone: "warning" },
      );
      return;
    }

    const normalizedMonth = normalizeBudgetMonth(budgetMonth);

    const nextErrors: FormErrors = {};
    const nextCategoryErrors: Record<string, string> = {};

    if (overallAmountMinor === null || overallAmountMinor <= 0) {
      nextErrors.amount = t("budget.create.alerts.invalidBudgetMessage");
    }

    if (!normalizedMonth) {
      nextErrors.month = t("budget.create.alerts.invalidMonthMessage");
    }

    categoryDrafts.forEach((item, index) => {
      const amount = categoryAmounts[index];

      if (amount === null || amount <= 0) {
        nextCategoryErrors[item.categoryId] = t(
          "budget.create.alerts.invalidCategoryMessage",
        );
      }
    });

    setErrors(nextErrors);
    setCategoryErrors(nextCategoryErrors);

    const hasCategoryErrors = Object.keys(nextCategoryErrors).length > 0;

    if (Object.keys(nextErrors).length > 0 || hasCategoryErrors) {
      if (hasCategoryErrors) setCategoriesOpen(true);

      scrollToAnchor(
        nextErrors.amount
          ? "amount"
          : nextErrors.month
            ? "month"
            : "categories",
      );
      return;
    }

    if (!normalizedMonth || overallAmountMinor === null) return;

    const categoryInputs = categoryDrafts.map((item) => {
      const amountLimit = parseAmountToMinor(item.amount, currencyCode);

      if (amountLimit === null || amountLimit <= 0) {
        throw new Error(t("budget.create.alerts.invalidCategoryMessage"));
      }

      return {
        categoryId: item.categoryId,
        amountLimit,
      };
    });

    setSaving(true);

    let createdBudget: monthlyBudget | null = null;
    const createdCategoryBudgetIds: string[] = [];

    try {
      // Create the overall budget without refreshing the overview.
      createdBudget = await createBudget(
        {
          workspaceId: activeWorkspaceId,
          budgetMonth: normalizedMonth,
          amountLimit: overallAmountMinor,
        },
        false,
      );

      // Create category allocations without intermediate refreshes.
      for (const item of categoryInputs) {
        const createdCategory = await createBudgetCategory(
          {
            budgetId: createdBudget.id,
            categoryId: item.categoryId,
            amountLimit: item.amountLimit,
          },
          false,
        );

        createdCategoryBudgetIds.push(createdCategory.id);
      }

      // Refresh the completed budget once.
      await fetchBudgetOverview(activeWorkspaceId, normalizedMonth, true);

      router.back();
    } catch (error) {
      const originalMessage =
        error instanceof Error
          ? error.message
          : t("budget.create.alerts.genericError");

      const rollbackErrors: string[] = [];

      // Remove successfully created category allocations in reverse order.
      for (const categoryBudgetId of [...createdCategoryBudgetIds].reverse()) {
        try {
          await deleteBudgetCategory(categoryBudgetId, false);
        } catch (rollbackError) {
          rollbackErrors.push(
            rollbackError instanceof Error
              ? rollbackError.message
              : "Failed to remove a category allocation.",
          );
        }
      }

      // Remove the overall budget after attempting to remove its allocations.
      if (createdBudget) {
        try {
          await deleteBudget(createdBudget.id, false);
        } catch (rollbackError) {
          rollbackErrors.push(
            rollbackError instanceof Error
              ? rollbackError.message
              : "Failed to remove the newly created budget.",
          );
        }

        // Refresh once after the rollback attempt so the UI reflects
        // the database state, even if part of the rollback failed.
        try {
          await fetchBudgetOverview(activeWorkspaceId, normalizedMonth, true);
        } catch (refreshError) {
          rollbackErrors.push(
            refreshError instanceof Error
              ? refreshError.message
              : "Failed to refresh the budget overview.",
          );
        }
      }

      const message =
        rollbackErrors.length > 0
          ? `${originalMessage}\n\n${t("budget.create.alerts.genericError")}\n${rollbackErrors.join("\n")}`
          : originalMessage;

      feedback.alert(
        t("budget.create.alerts.createFailedTitle"),
        message,
        undefined,
        { tone: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

  if (monthPickerVisible) {
    return (
      <MonthYearPicker
        value={budgetMonth}
        onCancel={() => setMonthPickerVisible(false)}
        onSave={(value) => {
          setBudgetMonth(value);
          setMonthPickerVisible(false);
        }}
      />
    );
  }

  return (
    <SafeScreen backgroundColor={colors.background} edges={["bottom"]}>
      <View style={styles.screen}>
        <KeyboardAwareScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.workspaceRow}>
            <View
              style={[styles.workspaceDot, { backgroundColor: accent.accent }]}
            />
            <Text style={styles.workspaceName} numberOfLines={1}>
              {activeWorkspace?.name ?? t("budget.create.noWorkspace")}
            </Text>
            <Text style={styles.workspaceSeparator}>·</Text>
            <Text
              style={[styles.workspaceCurrency, { color: accent.accentDark }]}
            >
              {currencyCode}
            </Text>
          </View>

          <View
            style={[styles.amountCard, errors.amount && styles.cardError]}
            onLayout={trackAnchor("amount")}
          >
            <Text style={styles.amountLabel}>
              {t("budget.create.overallTitle")}
            </Text>

            <View style={styles.amountInputContainer}>
              <Text style={styles.currencyPrefix}>{currencyCode}</Text>
              <AmountInput
                value={overallAmount}
                onChangeText={handleOverallAmountChange}
                currency={currencyCode}
                placeholder={amountPlaceholder}
                placeholderTextColor={colors.textSecondary}
                style={styles.amountInput}
              />
            </View>

            <Text style={styles.hint}>
              {t("budget.create.overallHint", {
                defaultValue:
                  "Covers all your expenses, with or without a category limit.",
              })}
            </Text>
            <FieldError message={errors.amount} />
          </View>

          <View style={styles.monthFieldGroup} onLayout={trackAnchor("month")}>
            <Text style={styles.monthFieldLabel}>
              {t("budget.create.budgetMonth")}
            </Text>

            <Pressable
              style={({ pressed }) => [
                styles.monthField,
                pressed && styles.monthFieldPressed,
                errors.month && styles.cardError,
              ]}
              onPress={() => setMonthPickerVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={t("budget.create.budgetMonth")}
            >
              <View style={styles.monthFieldContent}>
                <CalendarDays size={20} color={accent.accent} />

                <Text style={styles.monthFieldValue}>
                  {formatMonthLabel(budgetMonth, locale)}
                </Text>
              </View>

              <ChevronDown size={20} color={colors.textSecondary} />
            </Pressable>
            <FieldError message={errors.month} />
          </View>

          <View style={styles.group} onLayout={trackAnchor("categories")}>
            <Pressable
              style={({ pressed }) => [
                styles.collapseHeader,
                pressed && styles.collapseHeaderPressed,
              ]}
              onPress={() => setCategoriesOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityState={{ expanded: categoriesOpen }}
            >
              <View style={styles.collapseTitleRow}>
                <Text style={styles.sectionTitle} numberOfLines={1}>
                  {t("budget.create.categoryTitle")}
                </Text>
                <Text style={styles.optionalText}>
                  {t("budget.create.optional", { defaultValue: "Optional" })}
                </Text>
              </View>

              {categoryDrafts.length > 0 && (
                <View
                  style={[
                    styles.countBadge,
                    { backgroundColor: accent.accentLight },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      { color: accent.accentDark },
                    ]}
                  >
                    {categoryDrafts.length}
                  </Text>
                </View>
              )}

              <ChevronDown
                size={20}
                color={colors.textSecondary}
                style={categoriesOpen ? styles.chevronOpen : undefined}
              />
            </Pressable>

            {categoriesOpen && (
              <View style={styles.collapseBody}>
                <Text style={styles.hint}>
                  {t("budget.create.categoryHint", {
                    defaultValue:
                      "Category limits are part of your overall budget, not extra.",
                  })}
                </Text>

                {categoriesLoading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator color={accent.accent} />
                    <Text style={styles.loadingText}>
                      {t("budget.create.loadingCategories")}
                    </Text>
                  </View>
                ) : categoriesError ? (
                  <View style={styles.messageCard}>
                    <Text style={styles.errorText}>{categoriesError}</Text>
                    <Pressable
                      onPress={() => void fetchCategories()}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[styles.retryText, { color: accent.accent }]}
                      >
                        {t("budget.create.tryAgain")}
                      </Text>
                    </Pressable>
                  </View>
                ) : (
                  categoryDrafts.length > 0 && (
                    <View style={styles.categoryList}>
                      {categoryDrafts.map((item) => {
                        const category = getCategory(item.categoryId);

                        return (
                          <View
                            key={item.categoryId}
                            style={[
                              styles.categoryCard,
                              categoryErrors[item.categoryId] &&
                                styles.cardError,
                            ]}
                          >
                            <View style={styles.categoryHeader}>
                              <View style={styles.categoryInfo}>
                                <AppIcon
                                  name={category?.icon ?? "Tag"}
                                  size={36}
                                  iconSize={18}
                                  color={category?.color ?? colors.primary}
                                  background
                                  backgroundColor={
                                    category?.color
                                      ? `${category.color}20`
                                      : colors.primaryLight
                                  }
                                />
                                <Text
                                  style={styles.categoryName}
                                  numberOfLines={1}
                                >
                                  {category?.name ??
                                    t("budget.create.unknownCategory")}
                                </Text>
                              </View>

                              <Pressable
                                onPress={() =>
                                  handleRemoveCategory(item.categoryId)
                                }
                                hitSlop={8}
                                style={styles.removeButton}
                                accessibilityRole="button"
                                accessibilityLabel={t(
                                  "budget.create.removeCategory",
                                )}
                              >
                                <Trash2 size={17} color={colors.danger} />
                              </Pressable>
                            </View>

                            <View style={styles.categoryAmountContainer}>
                              <Text style={styles.categoryCurrency}>
                                {currencyCode}
                              </Text>
                              <AmountInput
                                value={item.amount}
                                onChangeText={(value) =>
                                  handleCategoryAmountChange(
                                    item.categoryId,
                                    value,
                                  )
                                }
                                currency={currencyCode}
                                placeholder={amountPlaceholder}
                                placeholderTextColor={colors.textSecondary}
                                style={styles.categoryAmountInput}
                              />
                            </View>

                            <FieldError
                              message={categoryErrors[item.categoryId]}
                            />
                          </View>
                        );
                      })}
                    </View>
                  )
                )}

                {showAddRow && (
                  <Pressable
                    style={({ pressed }) => [
                      styles.addRow,
                      {
                        borderColor: accent.accent,
                        backgroundColor: accent.accentLight,
                      },
                      pressed && styles.addRowPressed,
                    ]}
                    onPress={() => setCategoryModalVisible(true)}
                    accessibilityRole="button"
                  >
                    <Plus size={18} color={accent.accentDark} />
                    <Text
                      style={[styles.addRowText, { color: accent.accentDark }]}
                    >
                      {t("budget.create.addCategoryTitle")}
                    </Text>
                  </Pressable>
                )}

                {!categoriesLoading &&
                  !categoriesError &&
                  categoryDrafts.length === 0 &&
                  availableCategories.length === 0 && (
                    <View style={styles.emptyCategories}>
                      <Text style={styles.emptyTitle}>
                        {t("budget.create.noCategoryLimits")}
                      </Text>
                    </View>
                  )}

                {overallAmountMinor !== null && categoryDrafts.length > 0 && (
                  <View style={styles.allocation}>
                    <View style={styles.allocationRow}>
                      <Text style={styles.allocationLabel}>
                        {t("budget.create.categoryLimits")}
                      </Text>
                      <Text style={styles.allocationValue}>
                        {currencyCode}{" "}
                        {formatMinorToInput(categoryTotalMinor, currencyCode)}
                        {" / "}
                        {formatMinorToInput(overallAmountMinor, currencyCode)}
                      </Text>
                    </View>

                    <View style={styles.allocationTrack}>
                      <View
                        style={[
                          styles.allocationFill,
                          {
                            width: `${allocationRatio * 100}%`,
                            backgroundColor: exceedsOverallLimit
                              ? colors.warning
                              : accent.accent,
                          },
                        ]}
                      />
                    </View>
                  </View>
                )}
              </View>
            )}

            {exceedsOverallLimit && (
              <View style={styles.warningCard}>
                <Text style={styles.warningTitle}>
                  {t("budget.create.warningTitle")}
                </Text>
                <Text style={styles.warningDescription}>
                  {t("budget.create.warningDescription")}
                </Text>
              </View>
            )}
          </View>
        </KeyboardAwareScrollView>

        <View style={styles.footer}>
          <Pressable
            style={({ pressed }) => [
              styles.saveButton,
              {
                backgroundColor: pressed ? accent.accentDark : accent.accent,
              },
              saveDisabled && styles.disabledButton,
            ]}
            onPress={handleSave}
            disabled={saveDisabled}
            accessibilityRole="button"
            accessibilityState={{ disabled: saveDisabled, busy: saving }}
          >
            {saving ? (
              <>
                <ActivityIndicator size="small" color={colors.textOnPrimary} />
                <Text style={styles.saveButtonText}>
                  {t("budget.create.creating")}
                </Text>
              </>
            ) : (
              <>
                <Check size={19} color={colors.textOnPrimary} />
                <Text style={styles.saveButtonText}>
                  {t("budget.create.create")}
                </Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      <CategorySelectionModal
        visible={categoryModalVisible}
        onClose={() => setCategoryModalVisible(false)}
        onSelect={handleAddCategory}
        categories={availableCategories}
        title={t("budget.create.addCategoryTitle")}
        subtitle={t("budget.create.addCategorySubtitle")}
        emptyMessage={t("budget.create.allCategoriesAdded")}
      />
    </SafeScreen>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <View
      style={styles.fieldError}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <AlertTriangle size={14} color={colors.danger} />
      <Text style={styles.fieldErrorText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xl, gap: spacing.lg },
  group: { gap: spacing.sm },
  cardError: { borderColor: colors.danger },
  fieldError: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  fieldErrorText: {
    flex: 1,
    color: colors.danger,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
    lineHeight: 18,
  },

  /* Header */
  header: {
    gap: spacing.xs,
  },
  title: {
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
    color: colors.text,
  },
  workspaceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  workspaceDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
  },
  workspaceName: {
    flexShrink: 1,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
    color: colors.textSecondary,
  },
  workspaceSeparator: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  workspaceCurrency: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    color: colors.primary,
  },

  /* Overall amount */
  amountCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  amountLabel: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
    color: colors.textSecondary,
  },
  amountInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 60,
  },
  currencyPrefix: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    color: colors.textSecondary,
  },
  amountInput: {
    flex: 1,
    height: 60,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
    fontSize: typography.size.xxxl,
    fontFamily: fonts.display.bold,
    color: colors.text,
  },
  hint: {
    fontSize: typography.size.caption,
    lineHeight: 18,
    color: colors.textSecondary,
  },

  /* Collapsible categories */
  collapseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    minHeight: 56,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  collapseHeaderPressed: { backgroundColor: colors.background },
  collapseTitleRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "baseline",
    gap: spacing.sm,
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    color: colors.text,
  },
  optionalText: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  countBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeText: {
    fontSize: typography.size.xs,
    fontFamily: fonts.body.bold,
    color: colors.primary,
  },
  chevronOpen: { transform: [{ rotate: "180deg" }] },
  collapseBody: { gap: spacing.md },

  /* Add row (also the empty state) */
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    minHeight: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  addRowPressed: { opacity: 0.8 },
  addRowText: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  /* States */
  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.lg,
  },
  loadingText: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  messageCard: {
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorText: { color: colors.danger, fontSize: typography.size.sm },
  retryText: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    marginTop: spacing.sm,
  },
  emptyCategories: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
  },
  emptyTitle: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  emptyDescription: {
    fontSize: typography.size.caption,
    lineHeight: 18,
    color: colors.textSecondary,
  },

  /* Month picker field */
  monthFieldGroup: {
    gap: spacing.sm,
  },
  monthFieldLabel: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
    color: colors.textSecondary,
  },
  monthField: {
    minHeight: 54,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthFieldPressed: {
    backgroundColor: colors.background,
  },
  monthFieldContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  monthFieldValue: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    color: colors.text,
  },

  /* Category cards */
  categoryList: { gap: spacing.md },
  categoryCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  categoryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  categoryInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: spacing.sm,
  },
  categoryIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryIconText: { fontSize: 17, color: colors.text },
  categoryName: {
    flexShrink: 1,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    color: colors.text,
  },
  removeButton: { padding: spacing.xs },
  categoryAmountContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    minHeight: 48,
  },
  categoryCurrency: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
  categoryAmountInput: {
    flex: 1,
    fontSize: typography.size.md,
    color: colors.text,
    paddingVertical: spacing.sm,
  },

  /* Allocation */
  allocation: { gap: spacing.sm },
  allocationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.md,
  },
  allocationLabel: {
    fontSize: typography.size.caption,
    color: colors.textSecondary,
  },
  allocationValue: {
    flexShrink: 1,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.semibold,
    color: colors.text,
  },
  allocationTrack: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: radius.full,
    overflow: "hidden",
  },
  allocationFill: {
    height: "100%",
    borderRadius: radius.full,
  },

  /* Warning */
  warningCard: {
    backgroundColor: colors.warningLight,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  warningTitle: {
    fontSize: typography.size.caption,
    fontFamily: fonts.body.bold,
    color: colors.warning,
  },
  warningDescription: {
    fontSize: typography.size.caption,
    lineHeight: 18,
    color: colors.textSecondary,
  },

  /* Footer */
  footer: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cancelButton: {
    flex: 1,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cancelButtonPressed: { backgroundColor: colors.background },
  cancelButtonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.medium,
    color: colors.textSecondary,
  },
  saveButton: {
    flex: 2,
    minHeight: 54,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  disabledButton: { opacity: 0.5 },
  saveButtonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    color: colors.textOnPrimary,
  },

  /* Category sheet */
  modalEmpty: { padding: spacing.lg },
  categoryOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  categoryOptionName: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
    color: colors.text,
  },
});
