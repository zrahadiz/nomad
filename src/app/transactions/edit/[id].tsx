import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";

import { useLocalSearchParams, useRouter } from "expo-router";

import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Info,
  Save,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import { AmountInput } from "@/components/forms/amount-input";
import { SafeScreen } from "@/components/layout/safe-screen";
import {
  TransactionFormCard,
  TransactionInlineNotice,
  TransactionOptionSheet,
  TransactionSectionHeader,
  TransactionSelectRow,
} from "@/components/transactions";
import { AppIcon } from "@/components/ui/app-icon";
import { DatePickerField } from "@/components/ui/date-picker-field";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { formatMoney } from "@/lib/finance/calculations";
import { formatMinorToInput, parseAmountToMinor } from "@/lib/finance/currency";
import { isValidCurrencyAmountInput } from "@/lib/finance/currency-input";
import { isValidDate } from "@/lib/helper/date";
import { feedback } from "@/lib/helper/feedback";
import { formatAccountType } from "@/lib/helper/format-account-type";

import { useCategoryStore } from "@/stores/use-category-store";
import { useFinanceStore } from "@/stores/use-finance-store";

import type { balanceAdjustmentDirection } from "@/types/finances";
import type { TransactionSheetOption } from "@/types/transaction";

type FieldKey = "account" | "category" | "amount" | "date";

type FormErrors = Partial<Record<FieldKey, string>>;

type FieldAnchor = "amount" | "details" | "date";

const ERROR_ORDER: FieldKey[] = ["amount", "account", "category", "date"];

const getAnchor = (key: FieldKey): FieldAnchor =>
  key === "account" || key === "category" ? "details" : key;

export default function EditTransactionScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [description, setDescription] = useState("");
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [adjustmentDirection, setAdjustmentDirection] =
    useState<balanceAdjustmentDirection>("increase");

  const [errors, setErrors] = useState<FormErrors>({});
  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const fieldY = useRef<Partial<Record<FieldAnchor, number>>>({});

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

  const clearErrors = (...keys: FieldKey[]) => {
    setErrors((current) => {
      if (!keys.some((key) => current[key])) return current;

      const next = { ...current };
      keys.forEach((key) => delete next[key]);
      return next;
    });
  };

  const trackAnchor = (anchor: FieldAnchor) => (event: LayoutChangeEvent) => {
    fieldY.current[anchor] = event.nativeEvent.layout.y;
  };

  const scrollToFirstError = (found: FormErrors) => {
    const first = ERROR_ORDER.find((key) => found[key]);
    if (!first) return;

    const y = fieldY.current[getAnchor(first)];
    if (y === undefined) return;

    scrollRef.current?.scrollTo({
      y: Math.max(0, y - spacing.lg),
      animated: true,
    });
  };

  const transactions = useFinanceStore((state) => state.transactions);
  const accounts = useFinanceStore((state) => state.accounts);
  const accountsLoading = useFinanceStore((state) => state.accountsLoading);
  const transactionsLoading = useFinanceStore(
    (state) => state.transactionsLoading,
  );
  const fetchAccounts = useFinanceStore((state) => state.fetchAccounts);
  const editTransaction = useFinanceStore((state) => state.editTransaction);

  const categories = useCategoryStore((state) => state.categories);
  const categoriesLoading = useCategoryStore(
    (state) => state.categoriesLoading,
  );
  const fetchCategories = useCategoryStore((state) => state.fetchCategories);

  const transaction = useMemo(
    () => transactions.find((item) => item.id === id),
    [transactions, id],
  );

  const isAdjustment = transaction?.type === "balance_adjustment";

  const isEditable =
    transaction?.type === "income" ||
    transaction?.type === "expense" ||
    isAdjustment;
  const currency = transaction?.currency ?? "MYR";

  const availableAccounts = useMemo(
    () =>
      accounts.filter(
        (account) => account.workspaceId === transaction?.workspaceId,
      ),
    [accounts, transaction?.workspaceId],
  );

  const availableCategories = useMemo(() => {
    if (!transaction) return [];

    return categories.filter(
      (category) =>
        category.type === transaction.type &&
        (!category.isArchived || category.id === transaction.categoryId),
    );
  }, [categories, transaction]);

  const selectedAccount = availableAccounts.find(
    (account) => account.id === accountId,
  );

  const selectedCategory = categories.find(
    (category) => category.id === categoryId,
  );

  const getCategoryDescription = (category: (typeof categories)[number]) => {
    if (category.isArchived) {
      return t("transactions.edit.categoryStatus.archived", {
        defaultValue: "Currently assigned · Archived",
      });
    }

    if (category.isDefault) {
      return t("transactions.edit.categoryStatus.default", {
        defaultValue: "Default category",
      });
    }

    return t("transactions.edit.categoryStatus.custom", {
      defaultValue: "Custom category",
    });
  };

  const accountOptions: TransactionSheetOption[] = availableAccounts.map(
    (account) => ({
      id: account.id,
      label: account.name,
      description: `${formatAccountType(account.type, t)} · ${account.currency}`,
      leading: (
        <AppIcon
          name={account.icon ?? "wallet"}
          color={account.color ?? colors.primary}
          size={40}
          iconSize={20}
          background
        />
      ),
    }),
  );

  const categoryOptions: TransactionSheetOption[] = availableCategories.map(
    (category) => ({
      id: category.id,
      label: category.name,
      description: t(
        category.isDefault
          ? "transactions.add.defaultCategory"
          : "transactions.add.customCategory",
      ),
      leading: (
        <AppIcon
          name={category.icon ?? "Tag"}
          size={36}
          iconSize={18}
          color={category.color ?? colors.primary}
          background
          backgroundColor={
            category.color ? `${category.color}20` : colors.primaryLight
          }
        />
      ),
    }),
  );

  const parsedAmount = parseAmountToMinor(amount, currency);

  // The button stays tappable so that Save can explain what is wrong.
  const saveDisabled = saving || !initialized;

  useEffect(() => {
    if (!transaction || initialized) return;

    setAccountId(transaction.accountId);
    setCategoryId(transaction.categoryId ?? "");
    setAmount(
      formatMinorToInput(transaction.amountMinor, transaction.currency),
    );
    setDate(transaction.date);
    setDescription(transaction.description ?? "");
    setAdjustmentDirection(transaction.adjustmentDirection ?? "increase");
    setInitialized(true);
  }, [transaction, initialized]);

  useEffect(() => {
    if (!transaction) return;

    void fetchAccounts(transaction.workspaceId);
  }, [transaction?.workspaceId, fetchAccounts]);

  useEffect(() => {
    if (categories.length === 0 && !categoriesLoading) {
      void fetchCategories();
    }
  }, [categories.length, categoriesLoading, fetchCategories]);

  const handleAmountChange = (value: string) => {
    if (isValidCurrencyAmountInput(value, currency)) {
      setAmount(value);
      clearErrors("amount");
    }
  };

  const handleSave = async () => {
    if (!transaction || !isEditable) return;

    const nextErrors: FormErrors = {};

    // Account and category are only editable for income and expenses.
    if (!isAdjustment) {
      if (!selectedAccount) {
        nextErrors.account = t(
          "transactions.edit.validation.accountRequired.message",
          { defaultValue: "Please select an account." },
        );
      } else if (selectedAccount.workspaceId !== transaction.workspaceId) {
        nextErrors.account = t(
          "transactions.edit.validation.invalidAccount.message",
          {
            defaultValue:
              "Please select an account from the original workspace.",
          },
        );
      }

      if (!selectedCategory) {
        nextErrors.category = t(
          "transactions.edit.validation.categoryRequired.message",
          { defaultValue: "Please select a category." },
        );
      } else if (selectedCategory.type !== transaction.type) {
        nextErrors.category = t(
          "transactions.edit.validation.invalidCategory.message",
          {
            defaultValue:
              "Please select a category matching this transaction type.",
          },
        );
      } else if (
        selectedCategory.isArchived &&
        selectedCategory.id !== transaction.categoryId
      ) {
        nextErrors.category = t(
          "transactions.edit.validation.archivedCategory.message",
          { defaultValue: "Please select an active category." },
        );
      }
    }

    if (parsedAmount === null || parsedAmount <= 0) {
      nextErrors.amount = t(
        "transactions.edit.validation.invalidAmount.message",
        { defaultValue: "Please enter an amount greater than zero." },
      );
    }

    if (!isValidDate(date)) {
      nextErrors.date = t("transactions.edit.validation.invalidDate.message", {
        defaultValue: "Please enter a valid date.",
      });
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      scrollToFirstError(nextErrors);
      return;
    }

    if (parsedAmount === null) return;

    try {
      setSaving(true);

      if (isAdjustment) {
        await editTransaction(transaction.id, {
          amountMinor: parsedAmount,
          description: description.trim() || null,
          date,
          adjustmentDirection,
        });
      } else {
        if (!selectedAccount || !selectedCategory) return;

        await editTransaction(transaction.id, {
          accountId: selectedAccount.id,
          categoryId: selectedCategory.id,
          amountMinor: parsedAmount,
          description: description.trim() || null,
          date,
        });
      }

      router.back();
    } catch (error) {
      feedback.alert(
        t("transactions.edit.errors.updateFailed.title", {
          defaultValue: "Unable to update transaction",
        }),
        error instanceof Error
          ? error.message
          : t("common.errors.generic", {
              defaultValue: "Something went wrong. Please try again.",
            }),
        undefined,
        { tone: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

  if (!transaction && transactionsLoading) {
    return (
      <SafeScreen backgroundColor={colors.background}>
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.stateDescription}>
            {t("transactions.edit.loading", {
              defaultValue: "Loading transaction...",
            })}
          </Text>
        </View>
      </SafeScreen>
    );
  }

  if (!transaction) {
    return (
      <StateScreen
        icon={
          <AppIcon
            name="wallet"
            size={48}
            iconSize={28}
            color={colors.textSecondary}
            background={false}
          />
        }
        title={t("transactions.edit.notFound.title", {
          defaultValue: "Transaction not found",
        })}
        description={t("transactions.edit.notFound.description", {
          defaultValue:
            "This transaction may have been deleted or is no longer available.",
        })}
        backLabel={t("common.goBack", { defaultValue: "Go back" })}
        onBack={() => router.back()}
      />
    );
  }

  if (!isEditable) {
    return (
      <StateScreen
        icon={<ArrowLeftRight size={32} color={colors.textSecondary} />}
        title={t("transactions.edit.transferNotEditable.title", {
          defaultValue: "Transfer cannot be edited here",
        })}
        description={t("transactions.edit.transferNotEditable.description", {
          defaultValue:
            "Transfer records are linked to another transaction and must be managed together.",
        })}
        backLabel={t("common.goBack", { defaultValue: "Go back" })}
        onBack={() => router.back()}
      />
    );
  }

  const transactionTypeLabel = isAdjustment
    ? t("transactions.types.balanceAdjustment", {
        defaultValue: "Balance adjustment",
      })
    : t(`transactions.types.${transaction.type}`, {
        defaultValue: transaction.type,
      });
  const amountChanged =
    parsedAmount !== null && parsedAmount !== transaction.amountMinor;

  return (
    <SafeScreen backgroundColor={colors.background} edges={["bottom"]}>
      <WorkspaceGate>
        <View style={styles.screen}>
          <KeyboardAwareScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View onLayout={trackAnchor("amount")}>
              <TransactionFormCard
                title={t("transactions.add.amount", {
                  defaultValue: "Amount",
                })}
                currency={currency}
              >
                <AmountInput
                  value={amount}
                  onChangeText={handleAmountChange}
                  currency={currency}
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                  style={styles.amountInput}
                />
                <Text style={styles.helperText}>
                  {parsedAmount !== null
                    ? t("transactions.edit.amountPreview", {
                        amount: formatMoney(parsedAmount, currency),
                        defaultValue: `Preview: ${formatMoney(parsedAmount, currency)}`,
                      })
                    : t("transactions.edit.amountPlaceholder", {
                        currency,
                        defaultValue: `Enter the amount in ${currency}.`,
                      })}
                </Text>
                {amountChanged ? (
                  <Text style={styles.helperText}>
                    {t("transactions.edit.originalAmount", {
                      amount: formatMoney(transaction.amountMinor, currency),
                      defaultValue: `Originally ${formatMoney(transaction.amountMinor, currency)}`,
                    })}
                  </Text>
                ) : null}
                <FieldError message={errors.amount} />
                <View style={styles.divider} />
                <View style={styles.noteRow}>
                  <Info size={14} color={colors.textSecondary} />
                  <Text style={styles.helperText}>
                    {t("transactions.edit.currencyNote", {
                      defaultValue:
                        "The currency is determined by your account and workspace.",
                    })}
                  </Text>
                </View>
              </TransactionFormCard>
            </View>

            {isAdjustment ? (
              <View style={styles.group} onLayout={trackAnchor("details")}>
                <TransactionSectionHeader
                  title={t("transactions.add.details", {
                    defaultValue: "Details",
                  })}
                />

                <TransactionFormCard
                  title={t("transactions.edit.adjustmentDirection", {
                    defaultValue: "Adjustment direction",
                  })}
                >
                  <View style={styles.directionOptions}>
                    <Pressable
                      onPress={() => setAdjustmentDirection("increase")}
                      accessibilityRole="radio"
                      accessibilityState={{
                        checked: adjustmentDirection === "increase",
                      }}
                      style={[
                        styles.directionOption,
                        adjustmentDirection === "increase" &&
                          styles.directionOptionSelected,
                      ]}
                    >
                      <ArrowUpRight
                        size={20}
                        color={
                          adjustmentDirection === "increase"
                            ? colors.success
                            : colors.textSecondary
                        }
                      />
                      <Text
                        style={[
                          styles.directionOptionText,
                          adjustmentDirection === "increase" &&
                            styles.directionOptionTextSelected,
                        ]}
                      >
                        {t(
                          "transactions.details.adjustmentDirections.increase",
                          {
                            defaultValue: "Balance increased",
                          },
                        )}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setAdjustmentDirection("decrease")}
                      accessibilityRole="radio"
                      accessibilityState={{
                        checked: adjustmentDirection === "decrease",
                      }}
                      style={[
                        styles.directionOption,
                        adjustmentDirection === "decrease" &&
                          styles.directionOptionSelected,
                      ]}
                    >
                      <ArrowDownRight
                        size={20}
                        color={
                          adjustmentDirection === "decrease"
                            ? colors.danger
                            : colors.textSecondary
                        }
                      />
                      <Text
                        style={[
                          styles.directionOptionText,
                          adjustmentDirection === "decrease" &&
                            styles.directionOptionTextSelected,
                        ]}
                      >
                        {t(
                          "transactions.details.adjustmentDirections.decrease",
                          {
                            defaultValue: "Balance decreased",
                          },
                        )}
                      </Text>
                    </Pressable>
                  </View>
                </TransactionFormCard>

                <TransactionInlineNotice
                  text={t("transactions.edit.adjustmentAccountNote", {
                    account:
                      selectedAccount?.name ??
                      t("transactions.edit.originalAccount", {
                        defaultValue: "its original account",
                      }),
                    defaultValue:
                      "This adjustment will remain assigned to {{account}}.",
                  })}
                />
              </View>
            ) : (
              <View style={styles.group} onLayout={trackAnchor("details")}>
                <TransactionSectionHeader
                  title={t("transactions.add.details", {
                    defaultValue: "Details",
                  })}
                />

                <View
                  style={[
                    styles.card,
                    (errors.account || errors.category) && styles.cardError,
                  ]}
                >
                  <TransactionSelectRow
                    label={t("transactions.add.account", {
                      defaultValue: "Account",
                    })}
                    value={selectedAccount?.name}
                    placeholder={t("transactions.add.selectAccount", {
                      defaultValue: "Select an account",
                    })}
                    hint={
                      selectedAccount
                        ? `${formatAccountType(selectedAccount.type, t)} · ${selectedAccount.currency}`
                        : t("transactions.edit.accountHint", {
                            defaultValue:
                              "Choose an account for this transaction",
                          })
                    }
                    leading={
                      <AppIcon
                        name={selectedAccount?.icon ?? "wallet"}
                        color={selectedAccount?.color ?? colors.primary}
                        size={40}
                        iconSize={20}
                        background
                      />
                    }
                    onPress={() => setAccountModalVisible(true)}
                  />
                  <View style={styles.divider} />
                  <TransactionSelectRow
                    label={t("transactions.add.category", {
                      defaultValue: "Category",
                    })}
                    value={selectedCategory?.name}
                    placeholder={t("transactions.add.selectCategory", {
                      defaultValue: "Select a category",
                    })}
                    hint={
                      selectedCategory
                        ? getCategoryDescription(selectedCategory)
                        : t("transactions.edit.categoryHint", {
                            type: transactionTypeLabel.toLowerCase(),
                            defaultValue: `Choose an ${transaction.type} category`,
                          })
                    }
                    leading={
                      <AppIcon
                        name={selectedCategory?.icon ?? "Tag"}
                        size={40}
                        iconSize={20}
                        color={selectedCategory?.color ?? colors.primary}
                        background
                        backgroundColor={
                          selectedCategory?.color
                            ? `${selectedCategory?.color}20`
                            : colors.primaryLight
                        }
                      />
                    }
                    onPress={() => setCategoryModalVisible(true)}
                  />
                </View>
                <FieldError message={errors.account} />
                <FieldError message={errors.category} />
                {availableAccounts.length === 0 && !accountsLoading ? (
                  <TransactionInlineNotice
                    text={t("transactions.edit.noAccounts", {
                      defaultValue:
                        "No accounts are available in this workspace.",
                    })}
                  />
                ) : null}
                {availableCategories.length === 0 && !categoriesLoading ? (
                  <TransactionInlineNotice
                    text={t("transactions.edit.noCategories", {
                      defaultValue:
                        "No categories available for this transaction type.",
                    })}
                  />
                ) : null}
              </View>
            )}

            <View style={styles.group} onLayout={trackAnchor("date")}>
              <DatePickerField
                label={t("transactions.add.date", { defaultValue: "Date" })}
                value={date}
                onChange={(value) => {
                  setDate(value);
                  clearErrors("date");
                }}
              />
              <FieldError message={errors.date} />
            </View>

            <View style={styles.group}>
              <TransactionSectionHeader
                title={t("transactions.add.description", {
                  defaultValue: "Description",
                })}
              />
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={t("transactions.add.descriptionPlaceholder", {
                  defaultValue: "e.g. Lunch with friends",
                })}
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, styles.descriptionInput]}
                maxLength={150}
                multiline
                textAlignVertical="top"
              />
              <Text style={styles.helperText}>
                {t("transactions.add.descriptionHint", {
                  defaultValue: "Optional, up to 150 characters.",
                })}
              </Text>
            </View>
          </KeyboardAwareScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={handleSave}
              disabled={saveDisabled}
              accessibilityRole="button"
              accessibilityState={{ disabled: saveDisabled, busy: saving }}
              style={({ pressed }) => [
                styles.saveButton,
                {
                  backgroundColor: pressed ? accent.accentDark : accent.accent,
                },
                saveDisabled && styles.disabledButton,
              ]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.textOnPrimary} />
              ) : (
                <Save size={20} color={colors.textOnPrimary} />
              )}
              <Text style={styles.saveButtonText}>
                {saving
                  ? t("transactions.edit.saving", {
                      defaultValue: "Saving changes...",
                    })
                  : t("transactions.edit.saveChanges", {
                      defaultValue: "Save changes",
                    })}
              </Text>
            </Pressable>
          </View>
        </View>

        <TransactionOptionSheet
          visible={accountModalVisible}
          onClose={() => setAccountModalVisible(false)}
          title={t("transactions.add.selectAccount", {
            defaultValue: "Select account",
          })}
          subtitle={t("transactions.edit.accountSheetSubtitle", {
            defaultValue: "Choose an account in this workspace.",
          })}
          options={accountOptions}
          selectedId={accountId}
          emptyText={
            accountsLoading
              ? t("transactions.edit.loadingAccounts", {
                  defaultValue: "Loading accounts...",
                })
              : t("transactions.edit.emptyAccounts", {
                  defaultValue: "No accounts available.",
                })
          }
          onSelect={(optionId) => {
            setAccountId(optionId);
            clearErrors("account");
            setAccountModalVisible(false);
          }}
        />
        <TransactionOptionSheet
          visible={categoryModalVisible}
          onClose={() => setCategoryModalVisible(false)}
          title={t("transactions.add.selectCategory", {
            defaultValue: "Select category",
          })}
          subtitle={t("transactions.edit.categorySheetSubtitle", {
            type: transactionTypeLabel.toLowerCase(),
            defaultValue: `Choose a category for this ${transaction.type}.`,
          })}
          options={categoryOptions}
          selectedId={categoryId}
          emptyText={
            categoriesLoading
              ? t("transactions.edit.loadingCategories", {
                  defaultValue: "Loading categories...",
                })
              : t("transactions.edit.emptyCategories", {
                  defaultValue: "No categories available.",
                })
          }
          onSelect={(optionId) => {
            setCategoryId(optionId);
            clearErrors("category");
            setCategoryModalVisible(false);
          }}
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

function StateScreen({
  icon,
  title,
  description,
  backLabel,
  onBack,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  backLabel: string;
  onBack: () => void;
}) {
  return (
    <SafeScreen backgroundColor={colors.background}>
      <View style={styles.centerState}>
        <View style={styles.stateIcon}>{icon}</View>
        <Text style={styles.stateTitle}>{title}</Text>
        <Text style={styles.stateDescription}>{description}</Text>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.primaryButtonPressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>{backLabel}</Text>
        </Pressable>
      </View>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: {
    padding: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  group: { gap: spacing.sm },
  directionOptions: {
    flexDirection: "row",
    gap: spacing.sm,
  },

  directionOption: {
    flex: 1,
    minHeight: 76,
    padding: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },

  directionOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },

  directionOptionText: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
    textAlign: "center",
  },

  directionOptionTextSelected: {
    color: colors.text,
    fontFamily: fonts.body.semibold,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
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
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  amountInput: {
    height: 56,
    paddingHorizontal: 0,
    backgroundColor: "transparent",
    borderWidth: 0,
    color: colors.text,
    fontSize: typography.size.xxxl,
    fontFamily: fonts.display.bold,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  helperText: {
    flexShrink: 1,
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    lineHeight: 18,
  },
  input: {
    minHeight: 50,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: typography.size.md,
  },
  descriptionInput: {
    minHeight: 96,
    paddingTop: spacing.md,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveButton: {
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
  },
  disabledButton: { opacity: 0.5 },
  saveButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  stateIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  stateTitle: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontFamily: fonts.body.semibold,
    textAlign: "center",
  },
  stateDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    textAlign: "center",
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    marginTop: spacing.sm,
  },
  primaryButtonPressed: { backgroundColor: colors.primaryDark },
  primaryButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
});
