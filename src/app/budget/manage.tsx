import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";

import { useLocalSearchParams, useRouter } from "expo-router";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Lock,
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
import { AmountInput } from "@/components/forms/amount-input";
import { SafeScreen } from "@/components/layout/safe-screen";
import { AppIcon } from "@/components/ui/app-icon";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { normalizeBudgetMonth } from "@/lib/finance/budget";
import {
  formatMinorToInput,
  getCurrencyDecimalDigits,
  parseAmountToMinor,
} from "@/lib/finance/currency";
import { isValidCurrencyAmountInput } from "@/lib/finance/currency-input";
import { formatMonthLabel } from "@/lib/helper/date";

import { useBudgetStore } from "@/stores/use-budget-store";
import { useCategoryStore } from "@/stores/use-category-store";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import type { financialCategory } from "@/types/finances";

import { feedback } from "@/lib/helper/feedback";
type FieldAnchor = "amount" | "categories";

type categoryBudgetDraft = {
  id: string | null;
  categoryId: string;
  amount: string;
};

export default function ManageBudgetScreen() {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const params = useLocalSearchParams<{ month?: string }>();

  const locale = i18n.language?.startsWith("id") ? "id-ID" : "en";
  const budgetMonth = normalizeBudgetMonth(params.month);

  const [overallAmount, setOverallAmount] = useState("");
  const [categoryDrafts, setCategoryDrafts] = useState<categoryBudgetDraft[]>(
    [],
  );
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [categoriesOpen, setCategoriesOpen] = useState(true);

  // Inline validation: one message per field, shown under that field.
  const [amountError, setAmountError] = useState<string | undefined>();
  const [categoryErrors, setCategoryErrors] = useState<Record<string, string>>(
    {},
  );
  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const fieldY = useRef<Partial<Record<FieldAnchor, number>>>({});

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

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

  const overview = useBudgetStore((state) => state.overview);
  const loading = useBudgetStore((state) => state.loading);
  const error = useBudgetStore((state) => state.error);
  const fetchBudgetOverview = useBudgetStore(
    (state) => state.fetchBudgetOverview,
  );
  const updateBudget = useBudgetStore((state) => state.updateBudget);
  const deleteBudget = useBudgetStore((state) => state.deleteBudget);
  const createBudgetCategory = useBudgetStore(
    (state) => state.createBudgetCategory,
  );
  const updateBudgetCategory = useBudgetStore(
    (state) => state.updateBudgetCategory,
  );
  const deleteBudgetCategory = useBudgetStore(
    (state) => state.deleteBudgetCategory,
  );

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

  const hasInvalidCategoryAmount = categoryAmounts.some(
    (amount) => amount === null,
  );

  const exceedsOverallLimit =
    overallAmountMinor !== null && categoryTotalMinor > overallAmountMinor;

  const budget = overview?.budget;
  const isCorrectBudget = !!budget && budget.budgetMonth === budgetMonth;

  const getCategory = (categoryId: string) =>
    expenseCategories.find((category) => category.id === categoryId);

  const handleAddCategory = (category: financialCategory) => {
    setCategoryDrafts((current) => [
      ...current,
      { id: null, categoryId: category.id, amount: "" },
    ]);
    setCategoryModalVisible(false);
  };

  const handleOverallAmountChange = (value: string) => {
    if (isValidCurrencyAmountInput(value, currencyCode)) {
      setOverallAmount(value);
      setAmountError(undefined);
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

  const handleRemoveCategory = (categoryId: string) => {
    setCategoryDrafts((current) =>
      current.filter((item) => item.categoryId !== categoryId),
    );
    clearCategoryError(categoryId);
  };

  const handleSave = async () => {
    if (!activeWorkspaceId || !budgetMonth || !budget) return;

    const nextAmountError =
      overallAmountMinor === null || overallAmountMinor <= 0
        ? t("budget.manage.alerts.invalidBudgetMessage")
        : undefined;

    const nextCategoryErrors: Record<string, string> = {};

    categoryDrafts.forEach((item, index) => {
      const amount = categoryAmounts[index];

      if (amount === null || amount <= 0) {
        nextCategoryErrors[item.categoryId] = t(
          "budget.manage.alerts.invalidCategoryMessage",
        );
      }
    });

    setAmountError(nextAmountError);
    setCategoryErrors(nextCategoryErrors);

    const hasCategoryErrors = Object.keys(nextCategoryErrors).length > 0;

    if (nextAmountError || hasCategoryErrors) {
      // The category list can be collapsed: open it so the errors are visible.
      if (hasCategoryErrors) setCategoriesOpen(true);

      scrollToAnchor(nextAmountError ? "amount" : "categories");
      return;
    }

    // Already validated above; this check only narrows the types.
    if (overallAmountMinor === null) return;

    const categoryInputs = categoryDrafts.map((item) => ({
      ...item,
      amountLimit: parseAmountToMinor(item.amount, currencyCode)!,
    }));

    const originalCategories = overview?.categories ?? [];

    setSaving(true);

    try {
      if (overallAmountMinor !== budget.amountLimit) {
        await updateBudget(budget.id, { amountLimit: overallAmountMinor });
      }

      const retainedIds = new Set(
        categoryInputs
          .map((item) => item.id)
          .filter((id): id is string => id !== null),
      );

      for (const original of originalCategories) {
        if (!retainedIds.has(original.id)) {
          await deleteBudgetCategory(original.id);
        }
      }

      for (const item of categoryInputs) {
        if (item.id) {
          const original = originalCategories.find(
            (category) => category.id === item.id,
          );

          if (original && original.amountLimit !== item.amountLimit) {
            await updateBudgetCategory(item.id, {
              amountLimit: item.amountLimit,
            });
          }
        } else {
          await createBudgetCategory({
            budgetId: budget.id,
            categoryId: item.categoryId,
            amountLimit: item.amountLimit,
          });
        }
      }

      await fetchBudgetOverview(activeWorkspaceId, budgetMonth);

      feedback.toast(t("budget.manage.alerts.updatedTitle"), {
        tone: "success",
      });
      router.back();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : t("budget.manage.alerts.genericUpdateError");

      feedback.alert(
        t("budget.manage.alerts.updateFailedTitle"),
        message,
        undefined,
        { tone: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudget = () => {
    if (!budgetMonth || !budget) return;

    const monthLabel = formatMonthLabel(budgetMonth, locale);

    feedback.alert(
      t("budget.manage.alerts.deleteConfirmTitle"),
      t("budget.manage.alerts.deleteConfirmMessage", { month: monthLabel }),
      [
        { text: t("budget.manage.alerts.deleteCancel"), style: "cancel" },
        {
          text: t("budget.manage.alerts.deleteConfirm"),
          style: "destructive",
          onPress: async () => {
            setSaving(true);

            try {
              await deleteBudget(budget.id);
              router.back();
            } catch (error) {
              const message =
                error instanceof Error
                  ? error.message
                  : t("budget.manage.alerts.deleteError");

              feedback.alert(
                t("budget.manage.alerts.deleteFailedTitle"),
                message,
                undefined,
                { tone: "error" },
              );
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  useEffect(() => {
    if (!activeWorkspaceId || !budgetMonth) return;
    void fetchBudgetOverview(activeWorkspaceId, budgetMonth);
  }, [activeWorkspaceId, budgetMonth, fetchBudgetOverview]);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    if (
      !budgetMonth ||
      saving ||
      !overview ||
      overview.budget.budgetMonth !== budgetMonth
    ) {
      return;
    }

    setOverallAmount(
      formatMinorToInput(overview.budget.amountLimit, currencyCode),
    );

    setCategoryDrafts(
      overview.categories.map((item) => ({
        id: item.id,
        categoryId: item.categoryId,
        amount: formatMinorToInput(item.amountLimit, currencyCode),
      })),
    );
  }, [overview, budgetMonth, currencyCode, saving]);

  if (!budgetMonth) {
    return (
      <SafeScreen>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>
            {t("budget.manage.invalidMonth", {
              defaultValue: "The budget month is invalid or missing.",
            })}
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.retryButton,
              { backgroundColor: accent.accentLight },
              pressed && styles.addButtonPressed,
            ]}
            onPress={() => router.back()}
            accessibilityRole="button"
          >
            <Text
              style={[styles.retryButtonText, { color: accent.accentDark }]}
            >
              {t("budget.manage.goBack", { defaultValue: "Go back" })}
            </Text>
          </Pressable>
        </View>
      </SafeScreen>
    );
  }

  if (loading || !isCorrectBudget) {
    return (
      <SafeScreen>
        <View style={styles.centerContainer}>
          {loading ? (
            <>
              <ActivityIndicator color={accent.accent} size="large" />
              <Text style={styles.loadingText}>
                {t("budget.manage.loadingBudget")}
              </Text>
            </>
          ) : error ? (
            <>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable
                style={({ pressed }) => [
                  styles.retryButton,
                  { backgroundColor: accent.accentLight },
                  pressed && styles.addButtonPressed,
                ]}
                onPress={() => {
                  if (activeWorkspaceId && budgetMonth) {
                    void fetchBudgetOverview(activeWorkspaceId, budgetMonth);
                  }
                }}
                accessibilityRole="button"
              >
                <Text
                  style={[styles.retryButtonText, { color: accent.accentDark }]}
                >
                  {t("budget.manage.tryAgain")}
                </Text>
              </Pressable>
            </>
          ) : (
            <Text style={styles.loadingText}>
              {t("budget.manage.noBudget")}
            </Text>
          )}
        </View>
      </SafeScreen>
    );
  }

  const saveDisabled = saving;

  const amountPlaceholder =
    getCurrencyDecimalDigits(currencyCode) === 0 ? "0" : "0.00";

  const allocationRatio =
    overallAmountMinor !== null && overallAmountMinor > 0
      ? Math.min(categoryTotalMinor / overallAmountMinor, 1)
      : 0;

  const showAddRow =
    !categoriesLoading && !categoriesError && availableCategories.length > 0;

  return (
    <SafeScreen backgroundColor={colors.background} edges={["bottom"]}>
      <WorkspaceGate>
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
                style={[
                  styles.workspaceDot,
                  { backgroundColor: accent.accent },
                ]}
              />
              <Text style={styles.workspaceName} numberOfLines={1}>
                {activeWorkspace?.name ?? t("budget.manage.noWorkspace")}
              </Text>
              <Text style={styles.workspaceSeparator}>·</Text>
              <Text
                style={[styles.workspaceCurrency, { color: accent.accentDark }]}
              >
                {currencyCode}
              </Text>
            </View>
            {/* 1. The one thing most people need: the overall limit */}
            <View
              style={[styles.amountCard, amountError && styles.cardError]}
              onLayout={trackAnchor("amount")}
            >
              <Text style={styles.amountLabel}>
                {t("budget.manage.overallTitle")}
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
                {t("budget.manage.overallHint", {
                  defaultValue:
                    "Covers all your expenses, with or without a category limit.",
                })}
              </Text>
              <FieldError message={amountError} />
            </View>

            {/* 2. Month: read-only here, the lock makes that obvious */}
            <View style={styles.periodRow}>
              <Lock size={16} color={colors.textSecondary} />
              <Text style={styles.periodLabel}>
                {t("budget.manage.period")}
              </Text>
              <Text style={styles.periodValue}>
                {formatMonthLabel(budgetMonth, locale)}
              </Text>
            </View>

            {/* 3. Optional category limits: collapsed until needed */}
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
                    {t("budget.manage.categoryTitle")}
                  </Text>
                  <Text style={styles.optionalText}>
                    {t("budget.manage.optional", { defaultValue: "Optional" })}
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
                    {t("budget.manage.categoryHint", {
                      defaultValue:
                        "Category limits are part of your overall budget, not extra.",
                    })}
                  </Text>

                  {categoriesLoading ? (
                    <View style={styles.loadingContainer}>
                      <ActivityIndicator color={accent.accent} />
                      <Text style={styles.loadingText}>
                        {t("budget.manage.loadingCategories")}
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
                          {t("budget.manage.tryAgain")}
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
                                      t("budget.manage.unknownCategory")}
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
                                    "budget.manage.removeCategory",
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

                  {/* The add row doubles as the empty state */}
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
                        style={[
                          styles.addRowText,
                          { color: accent.accentDark },
                        ]}
                      >
                        {t("budget.manage.addCategoryTitle")}
                      </Text>
                    </Pressable>
                  )}

                  {!categoriesLoading &&
                    !categoriesError &&
                    categoryDrafts.length === 0 &&
                    availableCategories.length === 0 && (
                      <View style={styles.emptyCategories}>
                        <Text style={styles.emptyTitle}>
                          {t("budget.manage.noCategoryLimits")}
                        </Text>
                      </View>
                    )}

                  {/* Allocation: one slim line, only once there is something to show */}
                  {overallAmountMinor !== null && categoryDrafts.length > 0 && (
                    <View style={styles.allocation}>
                      <View style={styles.allocationRow}>
                        <Text style={styles.allocationLabel}>
                          {t("budget.manage.categoryLimits")}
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

              {/* Shown even when collapsed, since it affects saving */}
              {exceedsOverallLimit && (
                <View style={styles.warningCard}>
                  <Text style={styles.warningTitle}>
                    {t("budget.manage.warningTitle")}
                  </Text>
                  <Text style={styles.warningDescription}>
                    {t("budget.manage.warningDescription")}
                  </Text>
                </View>
              )}
            </View>

            {/* Delete: separated from the save actions */}
            <Pressable
              style={({ pressed }) => [
                styles.deleteButton,
                pressed && styles.deleteButtonPressed,
                saving && styles.disabledButton,
              ]}
              onPress={handleDeleteBudget}
              disabled={saving}
              accessibilityRole="button"
            >
              <Trash2 size={17} color={colors.danger} />
              <Text style={styles.deleteButtonText}>
                {t("budget.manage.delete")}
              </Text>
            </Pressable>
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
                  <ActivityIndicator
                    size="small"
                    color={colors.textOnPrimary}
                  />
                  <Text style={styles.saveButtonText}>
                    {t("budget.manage.saving")}
                  </Text>
                </>
              ) : (
                <>
                  <Check size={19} color={colors.textOnPrimary} />
                  <Text style={styles.saveButtonText}>
                    {t("budget.manage.save")}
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
          title={t("budget.manage.addCategoryTitle")}
          subtitle={t("budget.manage.addCategorySubtitle")}
          emptyMessage={t("budget.manage.allCategoriesAdded")}
        />
      </WorkspaceGate>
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

  /* Period (read-only) */
  periodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  periodLabel: {
    flex: 1,
    fontSize: typography.size.sm,
    color: colors.textSecondary,
  },
  periodValue: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    color: colors.text,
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
  addButtonPressed: { opacity: 0.8 },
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

  /* Delete */
  deleteButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },
  deleteButtonPressed: { opacity: 0.8 },
  deleteButtonText: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    color: colors.danger,
  },

  /* Loading / error / empty (full screen) */
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  retryButton: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
  },
  retryButtonText: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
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
