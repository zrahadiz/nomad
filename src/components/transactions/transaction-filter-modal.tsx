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

import { AlertTriangle, Check, X } from "lucide-react-native";

import { useTranslation } from "react-i18next";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import type {
  FilterAccount,
  FilterCategory,
  PeriodFilter,
  SortFilter,
  transactionFilter,
} from "@/types/transaction";

import { AppIcon } from "../ui/app-icon";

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
  const { t } = useTranslation();

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <Pressable style={styles.modalBackdrop} onPress={onClose} />

        <View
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
                      onPress={() => onPeriodChange(period.value)}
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
                  <View style={styles.dateInputGroup}>
                    <Text style={styles.inputLabel}>
                      {t("transactions.filterModal.date.start")}
                    </Text>
                    <TextInput
                      value={customStartDate}
                      onChangeText={onStartDateChange}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.textSecondary}
                      style={[
                        styles.textInput,
                        customDateIsInvalid && styles.textInputError,
                      ]}
                      autoCapitalize="none"
                      maxLength={10}
                    />
                  </View>

                  <View style={styles.dateInputGroup}>
                    <Text style={styles.inputLabel}>
                      {t("transactions.filterModal.date.end")}
                    </Text>
                    <TextInput
                      value={customEndDate}
                      onChangeText={onEndDateChange}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.textSecondary}
                      style={[
                        styles.textInput,
                        customDateIsInvalid && styles.textInputError,
                      ]}
                      autoCapitalize="none"
                      maxLength={10}
                    />
                  </View>

                  {customDateIsInvalid && (
                    <FieldError
                      message={t("transactions.filterModal.date.invalid")}
                    />
                  )}
                </View>
              )}
            </View>

            <View style={styles.sheetDivider} />

            {/* Categories */}
            <View style={styles.filterSection}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.filterSectionTitle}>
                  {t("transactions.filterModal.categories.title")}
                </Text>

                {selectedCategoryIds.length > 0 && (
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
                      {selectedCategoryIds.length}
                    </Text>
                  </View>
                )}
              </View>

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
                            color={category.color ?? colors.primary}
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
            </View>

            <View style={styles.sheetDivider} />

            {/* Accounts */}
            <View style={styles.filterSection}>
              <View style={styles.sectionTitleRow}>
                <Text style={styles.filterSectionTitle}>
                  {t("transactions.filterModal.accounts.title")}
                </Text>

                {selectedAccountIds.length > 0 && (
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
                      {selectedAccountIds.length}
                    </Text>
                  </View>
                )}
              </View>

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
                            color={account.color ?? colors.primary}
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
            </View>

            <View style={styles.sheetDivider} />

            {/* Amount range */}
            <View style={styles.filterSection}>
              <Text style={styles.filterSectionTitle}>
                {t("transactions.filterModal.amount.title")}
              </Text>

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
                  message={t("transactions.filterModal.amount.invalid")}
                />
              )}
            </View>

            <View style={styles.sheetDivider} />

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
      </View>
    </Modal>
  );
}

function FieldError({ message }: { message: string }) {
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
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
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
    gap: spacing.lg,
  },

  filterSection: {
    gap: spacing.md,
  },

  filterSectionTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  countBadge: {
    minWidth: 22,
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: radius.full,
  },

  countBadgeText: {
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  filterSectionDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    marginTop: -spacing.xs,
  },

  sheetDivider: {
    height: 1,
    backgroundColor: colors.border,
  },

  optionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  optionButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },

  optionText: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
  },

  optionTextSelected: {
    fontFamily: fonts.body.semibold,
  },

  dateRangeContainer: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },

  dateInputGroup: {
    flex: 1,
    gap: spacing.xs,
  },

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

  fieldError: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },

  fieldErrorText: {
    flex: 1,
    color: colors.danger,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
    lineHeight: 17,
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
