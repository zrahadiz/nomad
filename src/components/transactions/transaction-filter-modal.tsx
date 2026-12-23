import { useEffect, useState, type ReactNode } from "react";

import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CalendarDays, Check, ChevronDown, X } from "lucide-react-native";

import { useTranslation } from "react-i18next";

import { FieldError } from "@/components/forms/field-error";

import { colors, fonts, radius, spacing, typography, type WorkspaceAccent } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";
import { formatShortDate, isValidDate } from "@/lib/helper/date";

import type {
  FilterAccount,
  FilterCategory,
  PeriodFilter,
  SortFilter,
  transactionFilter,
} from "@/types/transaction";

import { AppIcon } from "../ui/app-icon";
import { CalendarDialog } from "../ui/calendar-dialog";

export const periods: {
  labelKey: string;
  value: PeriodFilter;
}[] = [
  {
    labelKey: "transactions.filterModal.periods.all",
    value: "all",
  },
  {
    labelKey: "transactions.filterModal.periods.thisMonth",
    value: "this_month",
  },
  {
    labelKey: "transactions.filterModal.periods.lastMonth",
    value: "last_month",
  },
  {
    labelKey: "transactions.filterModal.periods.last3Months",
    value: "last_3_months",
  },
  {
    labelKey: "transactions.filterModal.periods.thisYear",
    value: "this_year",
  },
  {
    labelKey: "transactions.filterModal.periods.custom",
    value: "custom",
  },
];

const sortingOptions: {
  labelKey: string;
  value: SortFilter;
}[] = [
  {
    labelKey: "transactions.filterModal.sorting.newest",
    value: "newest",
  },
  {
    labelKey: "transactions.filterModal.sorting.oldest",
    value: "oldest",
  },
  {
    labelKey: "transactions.filterModal.sorting.highest",
    value: "highest",
  },
  {
    labelKey: "transactions.filterModal.sorting.lowest",
    value: "lowest",
  },
];

function ExpandableSection({
  title,
  summary,
  expanded,
  onPress,
  accent,
  children,
}: {
  title: string;
  summary: string;
  expanded: boolean;
  onPress: () => void;
  accent: WorkspaceAccent;
  children: ReactNode;
}) {
  return (
    <View style={styles.expandableSection}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        style={styles.sectionToggle}
      >
        <View style={styles.sectionToggleText}>
          <Text style={styles.filterSectionTitle}>{title}</Text>
          <Text style={styles.sectionSummary} numberOfLines={1}>{summary}</Text>
        </View>
        <View style={[styles.sectionChevron, expanded && { backgroundColor: accent.accentLight }]}>
          <ChevronDown
            size={18}
            color={expanded ? accent.accentDark : colors.textSecondary}
            style={expanded ? styles.chevronExpanded : undefined}
          />
        </View>
      </Pressable>
      {expanded ? <View style={styles.sectionBody}>{children}</View> : null}
    </View>
  );
}

type TransactionFilterModalProps = {
  visible: boolean;
  onClose: () => void;
  onApply: () => void;
  onClear: () => void;

  activeFilter: transactionFilter;

  categories: FilterCategory[];
  accounts: FilterAccount[];
  currency: string;
  transactionCount: number;

  selectedPeriod: PeriodFilter;
  onPeriodChange: (value: PeriodFilter) => void;

  selectedCategoryIds: string[];
  onCategoryChange: (value: string[]) => void;

  selectedAccountIds: string[];
  onAccountChange: (value: string[]) => void;

  customStartDate: string;
  onStartDateChange: (value: string) => void;

  customEndDate: string;
  onEndDateChange: (value: string) => void;

  minimumAmount: string;
  onMinimumAmountChange: (value: string) => void;

  maximumAmount: string;
  onMaximumAmountChange: (value: string) => void;

  sortBy: SortFilter;
  onSortChange: (value: SortFilter) => void;

  customDateIsInvalid: boolean;
  amountIsInvalid: boolean;
};

export function TransactionFilterModal({
  visible,
  onClose,
  onApply,
  onClear,
  activeFilter,
  categories,
  accounts,
  currency,
  transactionCount,
  selectedPeriod,
  onPeriodChange,
  selectedCategoryIds,
  onCategoryChange,
  selectedAccountIds,
  onAccountChange,
  customStartDate,
  onStartDateChange,
  customEndDate,
  onEndDateChange,
  minimumAmount,
  onMinimumAmountChange,
  maximumAmount,
  onMaximumAmountChange,
  sortBy,
  onSortChange,
  customDateIsInvalid,
  amountIsInvalid,
}: TransactionFilterModalProps) {
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();
  const [categoriesExpanded, setCategoriesExpanded] = useState(false);
  const [accountsExpanded, setAccountsExpanded] = useState(false);
  const [amountExpanded, setAmountExpanded] = useState(false);
  const [editingDate, setEditingDate] = useState<"start" | "end" | null>(null);
  const dateLocale = i18n.language.startsWith("id") ? "id-ID" : "en-GB";

  useEffect(() => {
    if (amountIsInvalid) setAmountExpanded(true);
  }, [amountIsInvalid]);

  const toggleCategory = (categoryId: string) => {
    onCategoryChange(
      selectedCategoryIds.includes(categoryId)
        ? selectedCategoryIds.filter((id) => id !== categoryId)
        : [...selectedCategoryIds, categoryId],
    );
  };

  const toggleAccount = (accountId: string) => {
    onAccountChange(
      selectedAccountIds.includes(accountId)
        ? selectedAccountIds.filter((id) => id !== accountId)
        : [...selectedAccountIds, accountId],
    );
  };

  const filteredCategories = categories.filter((category) => {
    if (activeFilter === "income") {
      return category.type === "income";
    }

    if (activeFilter === "expense") {
      return category.type === "expense";
    }

    if (activeFilter === "transfers") {
      return false;
    }

    return category.type === "income" || category.type === "expense";
  });

  const isInvalid = customDateIsInvalid || amountIsInvalid;
  const categorySummary = selectedCategoryIds.length
    ? categories.filter((item) => selectedCategoryIds.includes(item.id)).map((item) => item.name).join(", ") || `${selectedCategoryIds.length}`
    : t("transactions.filterModal.summary.allCategories");
  const accountSummary = selectedAccountIds.length
    ? accounts.filter((item) => selectedAccountIds.includes(item.id)).map((item) => item.name).join(", ") || `${selectedAccountIds.length}`
    : t("transactions.filterModal.summary.allAccounts");
  const amountSummary = minimumAmount.trim() || maximumAmount.trim()
    ? `${minimumAmount.trim() || "0"} – ${maximumAmount.trim() || "…"} ${currency}`
    : t("transactions.filterModal.summary.anyAmount");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => editingDate ? setEditingDate(null) : onClose()}
    >
      <View style={styles.modalContainer}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel={t("transactions.filterModal.close")} />

        <View
          aria-hidden={Boolean(editingDate)}
          importantForAccessibility={editingDate ? "no-hide-descendants" : "auto"}
          style={[
            styles.bottomSheet,
            {
              paddingBottom: Math.max(insets.bottom, spacing.lg),
              maxHeight: "92%",
            },
          ]}
        >
          <View style={styles.grabber} />

          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleContainer}>
              <Text style={styles.sheetTitle}>
                {t("transactions.filterModal.title")}
              </Text>
              <Text style={styles.sheetSubtitle}>
                {t("transactions.filterModal.subtitle")}
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              style={styles.closeButton}
              accessibilityRole="button"
              accessibilityLabel={t("transactions.filterModal.close")}
            >
              <X size={20} color={colors.text} />
            </Pressable>
          </View>

          <KeyboardAwareScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
            keyboardShouldPersistTaps="handled"
            bottomOffset={20}
          >
            {/* Period */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>
                {t("transactions.filterModal.period")}
              </Text>

              <View style={styles.optionGrid}>
                {periods.map((period) => {
                  const selected = selectedPeriod === period.value;

                  return (
                    <Pressable
                      key={period.value}
                      onPress={() => {
                        onPeriodChange(period.value);
                        if (period.value !== "custom") setEditingDate(null);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      aria-checked={selected}
                      style={[
                        styles.optionButton,
                        selected && {
                          borderColor: accent.accent,
                          backgroundColor: accent.accentLight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selected && [
                            styles.optionTextSelected,
                            { color: accent.accentDark },
                          ],
                        ]}
                      >
                        {t(period.labelKey)}
                      </Text>

                      {selected && <Check size={15} color={accent.accent} />}
                    </Pressable>
                  );
                })}
              </View>

              {selectedPeriod === "custom" && (
                <View style={styles.dateRangeContainer}>
                  <View style={styles.dateFields}>
                    {([
                      { key: "start" as const, value: customStartDate },
                      { key: "end" as const, value: customEndDate },
                    ]).map(({ key, value }) => {
                      const label = t(`transactions.filterModal.date.${key}`);
                      const display = isValidDate(value)
                        ? formatShortDate(value, dateLocale, true)
                        : t("transactions.filterModal.date.select");
                      return (
                        <View key={key} style={styles.dateInputGroup}>
                          <Text style={styles.inputLabel}>{label}</Text>
                          <Pressable
                            onPress={() => setEditingDate(editingDate === key ? null : key)}
                            accessibilityRole="button"
                            accessibilityLabel={`${label}: ${display}`}
                            accessibilityState={{ expanded: editingDate === key }}
                            aria-expanded={editingDate === key}
                            style={[
                              styles.dateButton,
                              editingDate === key && { borderColor: accent.accent },
                            ]}
                          >
                            <Text style={[styles.dateButtonText, !isValidDate(value) && styles.datePlaceholder]} numberOfLines={1}>{display}</Text>
                            <CalendarDays size={17} color={accent.accentDark} />
                          </Pressable>
                        </View>
                      );
                    })}
                  </View>

                  {customDateIsInvalid && (
                    <FieldError
                      compact
                      message={t("transactions.filterModal.date.invalid")}
                    />
                  )}
                </View>
              )}
            </View>

            {/* Categories */}
            <ExpandableSection
              title={t("transactions.filterModal.categories.title")}
              summary={categorySummary}
              expanded={categoriesExpanded}
              onPress={() => setCategoriesExpanded((value) => !value)}
              accent={accent}
            >
              <Text style={styles.filterSectionDescription}>
                {t("transactions.filterModal.categories.description")}
              </Text>

              {filteredCategories.length === 0 ? (
                <Text style={styles.noOptionsText}>
                  {t("transactions.filterModal.categories.empty")}
                </Text>
              ) : (
                <View style={styles.selectionList}>
                  {filteredCategories.map((category) => {
                    const selected = selectedCategoryIds.includes(category.id);

                    return (
                      <Pressable
                        key={category.id}
                        onPress={() => toggleCategory(category.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        aria-checked={selected}
                        accessibilityLabel={activeFilter === "all" ? `${category.name}, ${t(`transactions.filters.${category.type === "income" ? "income" : "expenses"}`)}` : category.name}
                        style={[
                          styles.selectionRow,
                          selected && { backgroundColor: accent.accentLight },
                        ]}
                      >
                        <View style={styles.selectionLeft}>
                          <AppIcon
                            name={category.icon ?? "Tag"}
                            size={36}
                            iconSize={18}
                            color={category.color ?? accent.accent}
                          />

                          <View style={styles.categoryTextContainer}>
                            <Text style={styles.selectionLabel}>
                              {category.name}
                            </Text>

                            {activeFilter === "all" && (
                              <Text
                                style={[
                                  styles.categoryType,
                                  category.type === "income"
                                    ? styles.categoryIncome
                                    : styles.categoryExpense,
                                ]}
                              >
                                {t(
                                  `transactions.filters.${category.type === "income" ? "income" : "expenses"}`,
                                )}
                              </Text>
                            )}
                          </View>
                        </View>

                        <View
                          style={[
                            styles.checkbox,
                            selected && {
                              backgroundColor: accent.accent,
                              borderColor: accent.accent,
                            },
                          ]}
                        >
                          {selected && (
                            <Check size={13} color={accent.onAccent} />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </ExpandableSection>

            {/* Accounts */}
            <ExpandableSection
              title={t("transactions.filterModal.accounts.title")}
              summary={accountSummary}
              expanded={accountsExpanded}
              onPress={() => setAccountsExpanded((value) => !value)}
              accent={accent}
            >
              <Text style={styles.filterSectionDescription}>
                {t("transactions.filterModal.accounts.description")}
              </Text>

              {accounts.length === 0 ? (
                <Text style={styles.noOptionsText}>
                  {t("transactions.filterModal.accounts.empty")}
                </Text>
              ) : (
                <View style={styles.selectionList}>
                  {accounts.map((account) => {
                    const selected = selectedAccountIds.includes(account.id);

                    const accountTypeKey =
                      account.type === "e-wallet" ? "eWallet" : account.type;

                    return (
                      <Pressable
                        key={account.id}
                        onPress={() => toggleAccount(account.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        aria-checked={selected}
                        accessibilityLabel={account.name}
                        style={[
                          styles.selectionRow,
                          selected && { backgroundColor: accent.accentLight },
                        ]}
                      >
                        <View style={styles.selectionLeft}>
                          <AppIcon
                            name={account.icon ?? "wallet"}
                            size={36}
                            iconSize={18}
                            color={account.color ?? accent.accent}
                          />

                          <View style={styles.accountTextContainer}>
                            <Text style={styles.selectionLabel}>
                              {account.name}
                            </Text>
                            <Text style={styles.accountType}>
                              {t(`home.accountTypes.${accountTypeKey}`)}
                            </Text>
                          </View>
                        </View>

                        <View
                          style={[
                            styles.checkbox,
                            selected && {
                              backgroundColor: accent.accent,
                              borderColor: accent.accent,
                            },
                          ]}
                        >
                          {selected && (
                            <Check size={13} color={accent.onAccent} />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            </ExpandableSection>

            {/* Amount range */}
            <ExpandableSection
              title={t("transactions.filterModal.amount.title")}
              summary={amountSummary}
              expanded={amountExpanded || amountIsInvalid}
              onPress={() => setAmountExpanded((value) => !value)}
              accent={accent}
            >
              <Text style={styles.filterSectionDescription}>
                {t("transactions.filterModal.amount.description", {
                  currency,
                })}
              </Text>

              <View style={styles.amountRangeRow}>
                <View style={styles.amountInputGroup}>
                  <Text style={styles.inputLabel}>
                    {t("transactions.filterModal.amount.minimum")}
                  </Text>
                  <TextInput
                    value={minimumAmount}
                    onChangeText={onMinimumAmountChange}
                    accessibilityLabel={t("transactions.filterModal.amount.minimum")}
                    placeholder="0.00"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="decimal-pad"
                    style={[
                      styles.textInput,
                      amountIsInvalid && styles.textInputError,
                    ]}
                  />
                </View>

                <View style={styles.amountRangeSeparator}>
                  <Text style={styles.amountRangeSeparatorText}>
                    {t("transactions.filterModal.amount.separator")}
                  </Text>
                </View>

                <View style={styles.amountInputGroup}>
                  <Text style={styles.inputLabel}>
                    {t("transactions.filterModal.amount.maximum")}
                  </Text>
                  <TextInput
                    value={maximumAmount}
                    onChangeText={onMaximumAmountChange}
                    accessibilityLabel={t("transactions.filterModal.amount.maximum")}
                    placeholder="0.00"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="decimal-pad"
                    style={[
                      styles.textInput,
                      amountIsInvalid && styles.textInputError,
                    ]}
                  />
                </View>
              </View>

              {amountIsInvalid && (
                <FieldError
                  compact
                  message={t("transactions.filterModal.amount.invalid")}
                />
              )}
            </ExpandableSection>

            {/* Sorting */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>
                {t("transactions.filterModal.sorting.title")}
              </Text>

              <View style={styles.optionGrid}>
                {sortingOptions.map((option) => {
                  const selected = sortBy === option.value;

                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => onSortChange(option.value)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      aria-checked={selected}
                      style={[
                        styles.optionButton,
                        selected && {
                          borderColor: accent.accent,
                          backgroundColor: accent.accentLight,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selected && [
                            styles.optionTextSelected,
                            { color: accent.accentDark },
                          ],
                        ]}
                      >
                        {t(option.labelKey)}
                      </Text>

                      {selected && <Check size={15} color={accent.accent} />}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </KeyboardAwareScrollView>

          <View style={styles.sheetFooter}>
            <Pressable
              onPress={onClear}
              style={styles.resetButton}
              accessibilityRole="button"
            >
              <Text
                style={[styles.resetButtonText, { color: accent.accentDark }]}
              >
                {t("transactions.filterModal.actions.clear")}
              </Text>
            </Pressable>

            <Pressable
              disabled={isInvalid}
              onPress={onApply}
              accessibilityRole="button"
              accessibilityState={{ disabled: isInvalid }}
              style={({ pressed }) => [
                styles.applyButton,
                {
                  backgroundColor: pressed ? accent.accentDark : accent.accent,
                },
                isInvalid && styles.applyButtonDisabled,
              ]}
            >
              <Text
                style={[styles.applyButtonText, { color: accent.onAccent }]}
              >
                {t("transactions.filterModal.actions.showTransactions", {
                  count: transactionCount,
                })}
              </Text>
            </Pressable>
          </View>
        </View>
        <CalendarDialog
          embedded
          visible={Boolean(editingDate)}
          title={t(editingDate === "start" ? "transactions.filterModal.date.start" : "transactions.filterModal.date.end")}
          value={editingDate === "start" ? customStartDate : customEndDate}
          onClose={() => setEditingDate(null)}
          onSelect={(date) => {
            if (editingDate === "start") onStartDateChange(date);
            else onEndDateChange(date);
            setEditingDate(null);
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "flex-end",
    paddingBottom: 10,
  },

  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(42, 38, 32, 0.45)",
  },
  bottomSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    paddingTop: spacing.md,
    overflow: "hidden",
    flexShrink: 1,
  },

  grabber: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    marginBottom: spacing.md,
    backgroundColor: colors.sandDark,
  },

  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  sheetTitleContainer: {
    gap: 2,
  },

  sheetTitle: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontFamily: fonts.body.bold,
  },

  sheetSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  closeButton: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.sand,
    alignItems: "center",
    justifyContent: "center",
  },

  sheetContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    gap: spacing.md,
  },

  filterSection: {
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },

  filterSectionTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  expandableSection: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionToggle: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
  },
  sectionToggleText: { flex: 1, minWidth: 0, gap: spacing.xs },
  sectionSummary: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.regular,
  },
  sectionChevron: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  chevronExpanded: { transform: [{ rotate: "180deg" }] },
  sectionBody: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },

  filterSectionDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    marginTop: -spacing.xs,
  },

  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  optionButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.full,
    backgroundColor: colors.background,
  },

  optionText: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
  },

  optionTextSelected: {
    fontFamily: fonts.body.semibold,
  },

  dateRangeContainer: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },

  dateFields: { flexDirection: "row", gap: spacing.sm },

  dateInputGroup: {
    flex: 1,
    gap: spacing.xs,
  },

  dateButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
  },
  dateButtonText: { flexShrink: 1, color: colors.text, fontSize: typography.size.sm, fontFamily: fonts.body.medium },
  datePlaceholder: { color: colors.textSecondary },

  inputLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
  },

  textInput: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: typography.size.sm,
  },

  textInputError: {
    borderColor: colors.danger,
  },

  selectionList: {
    gap: spacing.xs,
  },

  selectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    minHeight: 52,
  },

  selectionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },

  selectionLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
  },

  categoryTextContainer: {
    flex: 1,
    gap: 2,
  },

  categoryType: {
    fontSize: typography.size.caption,
  },

  categoryIncome: {
    color: colors.success,
  },

  categoryExpense: {
    color: colors.danger,
  },

  accountTextContainer: {
    gap: 2,
  },

  accountType: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    textTransform: "capitalize",
  },

  checkbox: {
    width: 21,
    height: 21,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },

  noOptionsText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },

  amountRangeRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
  },

  amountInputGroup: {
    flex: 1,
    gap: spacing.xs,
  },

  amountRangeSeparator: {
    height: 44,
    justifyContent: "center",
  },

  amountRangeSeparatorText: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  sheetFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  resetButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },

  resetButtonText: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  applyButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    paddingVertical: spacing.md,
  },

  applyButtonDisabled: {
    opacity: 0.45,
  },

  applyButtonText: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
});
