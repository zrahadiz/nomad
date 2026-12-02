import { useEffect, useMemo, useRef, useState, type ComponentRef } from "react";

import { useRouter } from "expo-router";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Info,
  Plus,
  type LucideIcon,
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

import { AmountInput } from "@/components/forms/amount-input";
import { SafeScreen } from "@/components/layout/safe-screen";
import {
  TransactionFormCard,
  TransactionInlineNotice,
  TransactionOptionSheet,
  TransactionSectionHeader,
  TransactionSegmentedControl,
  TransactionSelectRow,
  TransactionWorkspaceAvatar,
} from "@/components/transactions";
import { AppIcon } from "@/components/ui/app-icon";
import { DatePickerField } from "@/components/ui/date-picker-field";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { formatMoney } from "@/lib/finance/calculations";
import { parseAmountToMinor } from "@/lib/finance/currency";
import {
  calculateEffectiveRate,
  calculateReceivedMinor,
} from "@/lib/finance/currency-converter";
import { isValidDate, toISODate } from "@/lib/helper/date";
import { formatAccountType } from "@/lib/helper/format-account-type";

import { useCategoryStore } from "@/stores/use-category-store";
import { useFinanceStore } from "@/stores/use-finance-store";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import type {
  NewTransactionType,
  TransactionSegmentOption,
  TransactionSheetOption,
  TransferRateMode,
} from "@/types/transaction";

import { feedback } from "@/lib/helper/feedback";
type FieldKey =
  | "fromWorkspace"
  | "toWorkspace"
  | "account"
  | "destinationAccount"
  | "category"
  | "amount"
  | "amountSent"
  | "exchangeRate"
  | "amountReceived"
  | "effectiveRate"
  | "date";

type FormErrors = Partial<Record<FieldKey, string>>;

// Where each error lives on screen, used to scroll to the first one.
type FieldAnchor =
  | "from"
  | "to"
  | "details"
  | "amount"
  | "amountSent"
  | "exchangeRate"
  | "amountReceived"
  | "date";

const TRANSFER_ERROR_ORDER: FieldKey[] = [
  "fromWorkspace",
  "account",
  "toWorkspace",
  "destinationAccount",
  "amountSent",
  "exchangeRate",
  "amountReceived",
  "effectiveRate",
  "date",
];

const SINGLE_ERROR_ORDER: FieldKey[] = [
  "amount",
  "account",
  "category",
  "date",
];

function getAnchor(key: FieldKey, isTransfer: boolean): FieldAnchor {
  switch (key) {
    case "fromWorkspace":
      return "from";
    case "toWorkspace":
    case "destinationAccount":
      return "to";
    case "account":
      return isTransfer ? "from" : "details";
    case "category":
      return "details";
    case "amountReceived":
    case "effectiveRate":
      return "amountReceived";
    default:
      return key;
  }
}

const transactionTypeOptions: {
  labelKey: string;
  value: NewTransactionType;
}[] = [
  { labelKey: "transactions.add.type.expense", value: "expense" },
  { labelKey: "transactions.add.type.income", value: "income" },
  { labelKey: "transactions.add.type.transfer", value: "transfer" },
];

export default function NewTransactionScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );

  const [type, setType] = useState<NewTransactionType>("expense");
  const [accountId, setAccountId] = useState("");
  const [destinationAccountId, setDestinationAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");

  const [fromWorkspaceId, setFromWorkspaceId] = useState(
    activeWorkspaceId ?? "",
  );
  const [toWorkspaceId, setToWorkspaceId] = useState(activeWorkspaceId ?? "");

  const [amountSent, setAmountSent] = useState("");
  const [amountReceived, setAmountReceived] = useState("");
  const [exchangeRate, setExchangeRate] = useState("");
  const [rateMode, setRateMode] = useState<TransferRateMode>("manual");

  const [date, setDate] = useState(toISODate(new Date()));
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  // Inline validation: one message per field, shown under that field.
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

  const scrollToFirstError = (found: FormErrors, transfer: boolean) => {
    const order = transfer ? TRANSFER_ERROR_ORDER : SINGLE_ERROR_ORDER;
    const first = order.find((key) => found[key]);
    if (!first) return;

    const y = fieldY.current[getAnchor(first, transfer)];
    if (y === undefined) return;

    scrollRef.current?.scrollTo({
      y: Math.max(0, y - spacing.lg),
      animated: true,
    });
  };

  const [accountModalVisible, setAccountModalVisible] = useState(false);
  const [destinationModalVisible, setDestinationModalVisible] = useState(false);
  const [categoryModalVisible, setCategoryModalVisible] = useState(false);
  const [fromWorkspaceModalVisible, setFromWorkspaceModalVisible] =
    useState(false);
  const [toWorkspaceModalVisible, setToWorkspaceModalVisible] = useState(false);

  const workspaces = useWorkspaceStore((state) => state.workspaces);

  const accounts = useFinanceStore((state) => state.accounts);
  const accountsLoading = useFinanceStore((state) => state.accountsLoading);
  const fetchAccounts = useFinanceStore((state) => state.fetchAccounts);
  const addTransaction = useFinanceStore((state) => state.addTransaction);
  const addTransfer = useFinanceStore((state) => state.addTransfer);

  const categories = useCategoryStore((state) => state.categories);
  const categoriesLoading = useCategoryStore(
    (state) => state.categoriesLoading,
  );
  const fetchCategories = useCategoryStore((state) => state.fetchCategories);

  const activeWorkspace = workspaces.find(
    (item) => item.id === activeWorkspaceId,
  );
  const currency = activeWorkspace?.currency_code ?? "MYR";

  const fromWorkspace = workspaces.find((item) => item.id === fromWorkspaceId);
  const toWorkspace = workspaces.find((item) => item.id === toWorkspaceId);

  const availableCategories = useMemo(() => {
    if (type === "transfer") return [];

    return categories.filter(
      (category) => category.type === type && !category.isArchived,
    );
  }, [categories, type]);

  const selectedCategory = availableCategories.find(
    (category) => category.id === categoryId,
  );

  const sourceAccounts = useMemo(
    () =>
      accounts.filter(
        (account) =>
          account.workspaceId ===
          (type === "transfer" ? fromWorkspaceId : activeWorkspaceId),
      ),
    [accounts, type, fromWorkspaceId, activeWorkspaceId],
  );

  const destinationAccounts = useMemo(
    () =>
      accounts.filter(
        (account) =>
          account.workspaceId === toWorkspaceId && account.id !== accountId,
      ),
    [accounts, toWorkspaceId, accountId],
  );

  const selectedAccount = sourceAccounts.find(
    (account) => account.id === accountId,
  );

  const selectedDestinationAccount = destinationAccounts.find(
    (account) => account.id === destinationAccountId,
  );

  const fromCurrency =
    selectedAccount?.currency ?? fromWorkspace?.currency_code ?? "MYR";

  const toCurrency =
    selectedDestinationAccount?.currency ?? toWorkspace?.currency_code ?? "MYR";

  const accountOptions: TransactionSheetOption[] = sourceAccounts.map(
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
        />
      ),
    }),
  );

  const destinationOptions: TransactionSheetOption[] = destinationAccounts.map(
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

  const workspaceOptions: TransactionSheetOption[] = workspaces.map(
    (workspace) => ({
      id: workspace.id,
      label: workspace.name,
      description: `${workspace.country_code} · ${workspace.currency_code}`,
      leading: (
        <TransactionWorkspaceAvatar countryCode={workspace.country_code} />
      ),
    }),
  );

  const parsedAmount = parseAmountToMinor(amount, currency);
  const parsedAmountSent = parseAmountToMinor(amountSent, fromCurrency);
  const parsedExchangeRate = Number(exchangeRate);

  const isValidExchangeRate =
    Number.isFinite(parsedExchangeRate) && parsedExchangeRate > 0;

  const calculatedReceivedMinor = useMemo(() => {
    if (
      !selectedAccount ||
      !selectedDestinationAccount ||
      parsedAmountSent === null ||
      !isValidExchangeRate
    ) {
      return null;
    }

    return calculateReceivedMinor(
      parsedAmountSent,
      fromCurrency,
      toCurrency,
      parsedExchangeRate,
    );
  }, [
    selectedAccount,
    selectedDestinationAccount,
    parsedAmountSent,
    isValidExchangeRate,
    parsedExchangeRate,
    fromCurrency,
    toCurrency,
  ]);

  const parsedActualReceived =
    selectedDestinationAccount && rateMode === "actual"
      ? parseAmountToMinor(amountReceived, toCurrency)
      : null;

  const finalAmountReceived =
    rateMode === "manual" ? calculatedReceivedMinor : parsedActualReceived;

  const effectiveExchangeRate =
    parsedAmountSent !== null && finalAmountReceived !== null
      ? calculateEffectiveRate(
          parsedAmountSent,
          finalAmountReceived,
          fromCurrency,
          toCurrency,
        )
      : null;

  const typeSegments: TransactionSegmentOption<NewTransactionType>[] =
    transactionTypeOptions.map((option) => ({
      label: t(option.labelKey),
      value: option.value,
      ...typeMeta[option.value],
    }));

  const rateModeSegments: TransactionSegmentOption<TransferRateMode>[] = [
    { label: t("transactions.add.rateMode.manual"), value: "manual" },
    { label: t("transactions.add.rateMode.actual"), value: "actual" },
  ];

  const canSave =
    type === "transfer"
      ? Boolean(fromWorkspace && toWorkspace)
      : Boolean(activeWorkspace);

  const isTransfer = type === "transfer";
  const saveDisabled = saving || !canSave;

  const saveLabel = saving
    ? isTransfer
      ? t("transactions.add.savingsTransfer")
      : t("transactions.add.savingTransaction")
    : type === "transfer"
      ? t("transactions.add.saveTransfer")
      : type === "income"
        ? t("transactions.add.saveIncome")
        : t("transactions.add.saveExpense");

  const showNoSourceAccounts = sourceAccounts.length === 0 && !accountsLoading;

  const showNoDestinationAccounts =
    destinationAccounts.length === 0 && !accountsLoading;

  const showNoCategories =
    availableCategories.length === 0 && !categoriesLoading;

  useEffect(() => {
    workspaces.forEach((workspace) => {
      void fetchAccounts(workspace.id);
    });
  }, [workspaces, fetchAccounts]);

  useEffect(() => {
    if (categories.length === 0 && !categoriesLoading) {
      void fetchCategories();
    }
  }, [categories.length, categoriesLoading, fetchCategories]);

  useEffect(() => {
    if (!activeWorkspaceId) return;

    setFromWorkspaceId((current) => current || activeWorkspaceId);
    setToWorkspaceId((current) => current || activeWorkspaceId);
  }, [activeWorkspaceId]);

  const handleTypeChange = (nextType: NewTransactionType) => {
    setType(nextType);
    setErrors({});
    setCategoryId("");
    setAccountId("");
    setDestinationAccountId("");
    setAmount("");
    setAmountSent("");
    setAmountReceived("");
    setExchangeRate("");

    if (nextType === "transfer" && activeWorkspaceId) {
      setFromWorkspaceId(activeWorkspaceId);
      setToWorkspaceId(activeWorkspaceId);
    }
  };

  const handleRateModeChange = (nextMode: TransferRateMode) => {
    setRateMode(nextMode);
    clearErrors("exchangeRate", "amountReceived", "effectiveRate");
    setAmountReceived("");
    setExchangeRate("");
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};

    if (type !== "transfer") {
      if (!selectedAccount) {
        next.account = t("transactions.add.alerts.accountRequiredMessage");
      }

      if (!categoryId) {
        next.category = t("transactions.add.alerts.categoryRequiredMessage");
      }

      if (parsedAmount === null || parsedAmount <= 0) {
        next.amount = t("transactions.add.alerts.invalidAmountMessage");
      }

      if (!isValidDate(date)) {
        next.date = t("transactions.add.alerts.invalidDateMessage");
      }

      return next;
    }

    const workspaceMessage = t(
      "transactions.add.alerts.workspaceRequiredMessage",
    );

    if (!fromWorkspace) next.fromWorkspace = workspaceMessage;
    if (!toWorkspace) next.toWorkspace = workspaceMessage;

    if (fromWorkspace && !selectedAccount) {
      next.account = t("transactions.add.alerts.sourceAccountRequiredMessage");
    }

    if (toWorkspace && !selectedDestinationAccount) {
      next.destinationAccount = t(
        "transactions.add.alerts.destinationAccountRequiredMessage",
      );
    }

    const accountsReady = Boolean(
      selectedAccount && selectedDestinationAccount,
    );

    if (selectedAccount && selectedDestinationAccount) {
      if (selectedAccount.id === selectedDestinationAccount.id) {
        next.destinationAccount = t(
          "transactions.add.alerts.invalidTransferMessage",
        );
      }

      if (
        selectedAccount.workspaceId !== fromWorkspaceId ||
        selectedDestinationAccount.workspaceId !== toWorkspaceId
      ) {
        next.account = t("transactions.add.alerts.invalidAccountMessage");
      }
    }

    // An empty field can parse to 0, so "not a positive amount" counts as missing.
    const amountSentValid = parsedAmountSent !== null && parsedAmountSent > 0;

    if (!amountSentValid) {
      next.amountSent = t(
        "transactions.add.alerts.invalidCurrencyAmountMessage",
        { currency: fromCurrency },
      );
    }

    if (
      accountsReady &&
      (finalAmountReceived === null || finalAmountReceived <= 0)
    ) {
      if (rateMode === "manual") {
        // A missing amount sent already has its own message above.
        if (!isValidExchangeRate || amountSentValid) {
          next.exchangeRate = t(
            "transactions.add.alerts.invalidExchangeRateMessage",
          );
        }
      } else {
        next.amountReceived = t(
          "transactions.add.alerts.invalidReceivedAmountMessage",
          { currency: toCurrency },
        );
      }
    } else if (
      accountsReady &&
      amountSentValid &&
      effectiveExchangeRate === null
    ) {
      next.effectiveRate = t(
        "transactions.add.alerts.invalidEffectiveRateMessage",
      );
    }

    if (!isValidDate(date)) {
      next.date = t("transactions.add.alerts.invalidDateMessage");
    }

    return next;
  };

  const handleSave = async () => {
    // Not something the user can fix in the form, so this stays a dialog.
    if (type !== "transfer" && (!activeWorkspaceId || !activeWorkspace)) {
      feedback.alert(
        t("transactions.add.alerts.noWorkspaceTitle"),
        t("transactions.add.alerts.noWorkspaceMessage"),
        undefined,
        { tone: "warning" },
      );
      return;
    }

    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      scrollToFirstError(nextErrors, type === "transfer");
      return;
    }

    if (type !== "transfer") {
      // Already validated above; these checks only narrow the types.
      if (
        !activeWorkspaceId ||
        !selectedAccount ||
        !categoryId ||
        parsedAmount === null
      ) {
        return;
      }

      try {
        setSaving(true);

        await addTransaction({
          workspaceId: activeWorkspaceId,
          accountId,
          type,
          categoryId,
          amountMinor: parsedAmount,
          description: description.trim() || null,
          date,
        });

        feedback.toast(t("transactions.add.alerts.transactionAddedTitle"), {
          tone: "success",
        });
        router.back();
      } catch (error) {
        // console.error("Failed to create transaction:", error);

        feedback.alert(
          t("transactions.add.alerts.transactionFailedTitle"),
          error instanceof Error
            ? error.message
            : t("transactions.add.alerts.genericError"),
          undefined,
          { tone: "error" },
        );
      } finally {
        setSaving(false);
      }

      return;
    }

    // Already validated above; these checks only narrow the types.
    if (
      !fromWorkspace ||
      !toWorkspace ||
      !selectedAccount ||
      !selectedDestinationAccount ||
      parsedAmountSent === null ||
      finalAmountReceived === null ||
      effectiveExchangeRate === null
    ) {
      return;
    }

    try {
      setSaving(true);

      await addTransfer({
        fromWorkspaceId,
        fromAccountId: selectedAccount.id,
        toWorkspaceId,
        toAccountId: selectedDestinationAccount.id,
        amountSentMinor: parsedAmountSent,
        amountReceivedMinor: finalAmountReceived,
        exchangeRate: effectiveExchangeRate,
        exchangeRateSource: rateMode,
        description: description.trim() || null,
        transferDate: date,
      });

      feedback.toast(t("transactions.add.alerts.transferAddedTitle"), {
        tone: "success",
      });
      router.back();
    } catch (error) {
      // console.error("Failed to create transfer:", error);

      feedback.alert(
        t("transactions.add.alerts.transferFailedTitle"),
        error instanceof Error
          ? error.message
          : t("transactions.add.alerts.genericError"),
        undefined,
        { tone: "error" },
      );
    } finally {
      setSaving(false);
    }
  };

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
            <TransactionSegmentedControl
              options={typeSegments}
              value={type}
              onChange={handleTypeChange}
            />

            {isTransfer ? (
              <>
                <View style={styles.group} onLayout={trackAnchor("from")}>
                  <TransactionSectionHeader
                    title={t("transactions.add.from")}
                    icon={<ArrowUpRight size={14} color={colors.danger} />}
                    iconBackground={colors.dangerLight}
                  />
                  <View
                    style={[
                      styles.card,
                      (errors.fromWorkspace || errors.account) &&
                        styles.cardError,
                    ]}
                  >
                    <TransactionSelectRow
                      context={t("transactions.add.from")}
                      label={t("transactions.add.workspace")}
                      value={fromWorkspace?.name}
                      placeholder={t("transactions.add.sourceWorkspace")}
                      hint={
                        fromWorkspace?.currency_code ??
                        t("transactions.add.chooseWorkspace")
                      }
                      leading={
                        <TransactionWorkspaceAvatar
                          countryCode={fromWorkspace?.country_code}
                        />
                      }
                      onPress={() => setFromWorkspaceModalVisible(true)}
                    />
                    <View style={styles.divider} />
                    <TransactionSelectRow
                      context={t("transactions.add.from")}
                      label={t("transactions.add.account")}
                      value={selectedAccount?.name}
                      placeholder={t("transactions.add.selectAccount")}
                      hint={
                        selectedAccount
                          ? `${formatAccountType(selectedAccount.type, t)} · ${selectedAccount.currency}`
                          : t("transactions.add.chooseSource")
                      }
                      leading={
                        <AppIcon
                          name={selectedAccount?.icon ?? "wallet"}
                          color={selectedAccount?.color ?? colors.primary}
                          size={40}
                          iconSize={20}
                        />
                      }
                      onPress={() => setAccountModalVisible(true)}
                    />
                  </View>
                  <FieldError message={errors.fromWorkspace} />
                  <FieldError message={errors.account} />
                  {showNoSourceAccounts ? (
                    <TransactionInlineNotice
                      text={t("transactions.add.noSourceAccounts")}
                    />
                  ) : null}
                </View>

                <View style={styles.group} onLayout={trackAnchor("to")}>
                  <TransactionSectionHeader
                    title={t("transactions.add.to")}
                    icon={<ArrowDownLeft size={14} color={colors.success} />}
                    iconBackground={colors.successLight}
                  />
                  <View
                    style={[
                      styles.card,
                      (errors.toWorkspace || errors.destinationAccount) &&
                        styles.cardError,
                    ]}
                  >
                    <TransactionSelectRow
                      context={t("transactions.add.to")}
                      label={t("transactions.add.workspace")}
                      value={toWorkspace?.name}
                      placeholder={t("transactions.add.destinationWorkspace")}
                      hint={
                        toWorkspace?.currency_code ??
                        t("transactions.add.chooseWorkspace")
                      }
                      leading={
                        <TransactionWorkspaceAvatar
                          countryCode={toWorkspace?.country_code}
                        />
                      }
                      onPress={() => setToWorkspaceModalVisible(true)}
                    />
                    <View style={styles.divider} />
                    <TransactionSelectRow
                      context={t("transactions.add.to")}
                      label={t("transactions.add.account")}
                      value={selectedDestinationAccount?.name}
                      placeholder={t(
                        "transactions.add.selectDestinationAccount",
                      )}
                      hint={
                        selectedDestinationAccount
                          ? `${formatAccountType(selectedDestinationAccount.type, t)} · ${selectedDestinationAccount.currency}`
                          : t("transactions.add.chooseDestination")
                      }
                      leading={
                        <AppIcon
                          name={selectedDestinationAccount?.icon ?? "wallet"}
                          color={
                            selectedDestinationAccount?.color ?? colors.primary
                          }
                          size={40}
                          iconSize={20}
                        />
                      }
                      onPress={() => setDestinationModalVisible(true)}
                    />
                  </View>
                  <FieldError message={errors.toWorkspace} />
                  <FieldError message={errors.destinationAccount} />
                  {showNoDestinationAccounts ? (
                    <TransactionInlineNotice
                      text={t("transactions.add.noDestinationAccounts")}
                    />
                  ) : null}
                </View>

                <View onLayout={trackAnchor("amountSent")}>
                  <TransactionFormCard
                    title={t("transactions.add.amountSent")}
                    currency={fromCurrency}
                  >
                    <AmountInput
                      value={amountSent}
                      currency={fromCurrency}
                      onChangeText={(value) => {
                        setAmountSent(value);
                        clearErrors("amountSent", "effectiveRate");
                      }}
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      style={styles.amountInput}
                    />
                    <Text style={styles.helperText}>
                      {parsedAmountSent !== null
                        ? t("transactions.add.amountPreview", {
                            amount: formatMoney(parsedAmountSent, fromCurrency),
                          })
                        : t("transactions.add.enterAmountToSend", {
                            currency: fromCurrency,
                          })}
                    </Text>
                    <FieldError message={errors.amountSent} />
                  </TransactionFormCard>
                </View>

                <View onLayout={trackAnchor("exchangeRate")}>
                  <TransactionFormCard
                    title={t("transactions.add.exchangeRate")}
                  >
                    <TransactionSegmentedControl
                      options={rateModeSegments}
                      value={rateMode}
                      onChange={handleRateModeChange}
                    />
                    {rateMode === "manual" ? (
                      <>
                        <Text style={styles.helperText}>
                          {t("transactions.add.enterExchangeRate", {
                            toCurrency,
                            fromCurrency,
                          })}
                        </Text>
                        <TextInput
                          value={exchangeRate}
                          onChangeText={(value) => {
                            if (/^\d*\.?\d{0,10}$/.test(value)) {
                              setExchangeRate(value);
                              clearErrors("exchangeRate", "effectiveRate");
                            }
                          }}
                          placeholder={t(
                            "transactions.add.exchangeRatePlaceholder",
                          )}
                          placeholderTextColor={colors.textSecondary}
                          style={[
                            styles.input,
                            styles.inputOnCard,
                            errors.exchangeRate && styles.inputError,
                          ]}
                          keyboardType="decimal-pad"
                        />
                        <FieldError message={errors.exchangeRate} />
                        {isValidExchangeRate ? (
                          <Text style={styles.helperText}>
                            {`1 ${fromCurrency} = ${parsedExchangeRate.toLocaleString(
                              "en",
                              { maximumFractionDigits: 10 },
                            )} ${toCurrency}`}
                          </Text>
                        ) : null}
                      </>
                    ) : (
                      <Text style={styles.helperText}>
                        {t("transactions.add.actualReceivedDescription")}
                      </Text>
                    )}
                  </TransactionFormCard>
                </View>

                <View onLayout={trackAnchor("amountReceived")}>
                  <TransactionFormCard
                    title={t("transactions.add.amountReceived")}
                    currency={toCurrency}
                  >
                    {rateMode === "manual" ? (
                      <>
                        {calculatedReceivedMinor !== null ? (
                          <Text style={styles.calculatedAmount}>
                            {formatMoney(calculatedReceivedMinor, toCurrency)}
                          </Text>
                        ) : (
                          <Text style={styles.calculatedPlaceholder}>
                            {t("transactions.add.enterAmountAndRate")}
                          </Text>
                        )}
                        <Text style={styles.helperText}>
                          {t("transactions.add.calculatedFromRate")}
                        </Text>
                      </>
                    ) : (
                      <>
                        <AmountInput
                          value={amountReceived}
                          currency={toCurrency}
                          onChangeText={(value) => {
                            setAmountReceived(value);
                            clearErrors("amountReceived", "effectiveRate");
                          }}
                          placeholder="0"
                          placeholderTextColor={colors.textSecondary}
                          style={styles.amountInput}
                        />
                        <Text style={styles.helperText}>
                          {parsedActualReceived !== null
                            ? t("transactions.add.amountPreview", {
                                amount: formatMoney(
                                  parsedActualReceived,
                                  toCurrency,
                                ),
                              })
                            : t("transactions.add.enterReceivedAmount", {
                                currency: toCurrency,
                              })}
                        </Text>
                      </>
                    )}
                    <FieldError
                      message={errors.amountReceived ?? errors.effectiveRate}
                    />
                  </TransactionFormCard>
                </View>

                {effectiveExchangeRate !== null ? (
                  <View style={styles.rateBanner}>
                    <Text style={styles.rateBannerTitle}>
                      {t("transactions.add.effectiveRate")}
                    </Text>
                    <Text style={styles.rateBannerValue}>
                      {`1 ${fromCurrency} = ${effectiveExchangeRate.toLocaleString(
                        "en",
                        { maximumFractionDigits: 10 },
                      )} ${toCurrency}`}
                    </Text>
                    <Text style={styles.rateBannerHelper}>
                      {t("transactions.add.effectiveRateDescription")}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <>
                <View onLayout={trackAnchor("amount")}>
                  <TransactionFormCard
                    title={t("transactions.add.amount")}
                    currency={currency}
                  >
                    <AmountInput
                      value={amount}
                      currency={currency}
                      onChangeText={(value) => {
                        setAmount(value);
                        clearErrors("amount");
                      }}
                      placeholder="0"
                      placeholderTextColor={colors.textSecondary}
                      style={styles.amountInput}
                    />
                    <Text style={styles.helperText}>
                      {parsedAmount !== null
                        ? t("transactions.add.amountPreview", {
                            amount: formatMoney(parsedAmount, currency),
                          })
                        : t("transactions.add.enterAmount", { currency })}
                    </Text>
                    <FieldError message={errors.amount} />
                    <View style={styles.divider} />
                    <View style={styles.noteRow}>
                      <Info size={14} color={colors.textSecondary} />
                      <Text style={styles.helperText}>
                        {t("transactions.add.workspaceCurrencyNote")}
                      </Text>
                    </View>
                  </TransactionFormCard>
                </View>

                <View style={styles.group} onLayout={trackAnchor("details")}>
                  <TransactionSectionHeader
                    title={t("transactions.add.details")}
                  />
                  <View
                    style={[
                      styles.card,
                      (errors.account || errors.category) && styles.cardError,
                    ]}
                  >
                    <TransactionSelectRow
                      label={t("transactions.add.account")}
                      value={selectedAccount?.name}
                      placeholder={t("transactions.add.selectAccount")}
                      hint={
                        selectedAccount
                          ? `${formatAccountType(selectedAccount.type, t)} · ${selectedAccount.currency}`
                          : t("transactions.add.chooseSource")
                      }
                      leading={
                        <AppIcon
                          name={selectedAccount?.icon ?? "wallet"}
                          color={selectedAccount?.color ?? colors.primary}
                          size={40}
                          iconSize={20}
                        />
                      }
                      onPress={() => setAccountModalVisible(true)}
                    />
                    <View style={styles.divider} />
                    <TransactionSelectRow
                      label={t("transactions.add.category")}
                      value={selectedCategory?.name}
                      placeholder={t("transactions.add.selectCategory")}
                      hint={
                        selectedCategory
                          ? selectedCategory.isDefault
                            ? t("transactions.add.defaultCategory")
                            : t("transactions.add.customCategory")
                          : t("transactions.add.chooseCategory", {
                              type: t(
                                `transactions.add.type.${type}`,
                              ).toLowerCase(),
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
                  {showNoSourceAccounts ? (
                    <TransactionInlineNotice
                      text={t("transactions.add.noSourceAccounts")}
                    />
                  ) : null}
                  {showNoCategories ? (
                    <TransactionInlineNotice
                      text={t("transactions.add.noCategories")}
                    />
                  ) : null}
                </View>
              </>
            )}

            <View style={styles.group} onLayout={trackAnchor("date")}>
              <DatePickerField
                label={t("transactions.add.date")}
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
                title={t("transactions.add.description")}
              />
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={
                  isTransfer
                    ? t("transactions.add.descriptionTransferPlaceholder")
                    : t("transactions.add.descriptionPlaceholder")
                }
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, styles.descriptionInput]}
                maxLength={150}
                multiline
                textAlignVertical="top"
              />
              <Text style={styles.helperText}>
                {t("transactions.add.descriptionHint")}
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
                <Plus size={20} color={colors.textOnPrimary} />
              )}
              <Text style={styles.saveButtonText}>{saveLabel}</Text>
            </Pressable>
          </View>
        </View>

        <TransactionOptionSheet
          visible={fromWorkspaceModalVisible}
          onClose={() => setFromWorkspaceModalVisible(false)}
          title={t("transactions.add.sheets.fromWorkspaceTitle")}
          subtitle={t("transactions.add.sheets.fromWorkspaceSubtitle")}
          options={workspaceOptions}
          selectedId={fromWorkspaceId}
          emptyText={t("transactions.add.noWorkspaces")}
          onSelect={(id) => {
            setFromWorkspaceId(id);
            setAccountId("");
            clearErrors("fromWorkspace", "account");
            setFromWorkspaceModalVisible(false);
          }}
        />
        <TransactionOptionSheet
          visible={accountModalVisible}
          onClose={() => setAccountModalVisible(false)}
          title={
            isTransfer
              ? t("transactions.add.sheets.fromAccountTitle")
              : t("transactions.add.sheets.selectAccountTitle")
          }
          subtitle={t("transactions.add.sheets.accountSubtitle")}
          options={accountOptions}
          selectedId={accountId}
          emptyText={
            accountsLoading
              ? t("transactions.add.loadingAccounts")
              : t("transactions.add.noAccounts")
          }
          onSelect={(id) => {
            setAccountId(id);
            clearErrors("account", "destinationAccount");
            setAccountModalVisible(false);
          }}
        />
        <TransactionOptionSheet
          visible={toWorkspaceModalVisible}
          onClose={() => setToWorkspaceModalVisible(false)}
          title={t("transactions.add.sheets.toWorkspaceTitle")}
          subtitle={t("transactions.add.sheets.toWorkspaceSubtitle")}
          options={workspaceOptions}
          selectedId={toWorkspaceId}
          emptyText={t("transactions.add.noWorkspaces")}
          onSelect={(id) => {
            setToWorkspaceId(id);
            setDestinationAccountId("");
            clearErrors("toWorkspace", "destinationAccount");
            setToWorkspaceModalVisible(false);
          }}
        />
        <TransactionOptionSheet
          visible={destinationModalVisible}
          onClose={() => setDestinationModalVisible(false)}
          title={t("transactions.add.sheets.toAccountTitle")}
          subtitle={t("transactions.add.sheets.destinationAccountSubtitle")}
          options={destinationOptions}
          selectedId={destinationAccountId}
          emptyText={
            accountsLoading
              ? t("transactions.add.loadingAccounts")
              : t("transactions.add.noDestinationAccounts")
          }
          onSelect={(id) => {
            setDestinationAccountId(id);
            clearErrors("destinationAccount");
            setDestinationModalVisible(false);
          }}
        />
        <TransactionOptionSheet
          visible={categoryModalVisible}
          onClose={() => setCategoryModalVisible(false)}
          title={t("transactions.add.sheets.categoryTitle")}
          subtitle={t("transactions.add.sheets.categorySubtitle")}
          options={categoryOptions}
          selectedId={categoryId}
          emptyText={t("transactions.add.noCategories")}
          onSelect={(id) => {
            setCategoryId(id);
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

const typeMeta: Record<
  NewTransactionType,
  { icon: LucideIcon; color: string; background: string }
> = {
  expense: {
    icon: ArrowUpRight,
    color: colors.danger,
    background: colors.dangerLight,
  },
  income: {
    icon: ArrowDownLeft,
    color: colors.success,
    background: colors.successLight,
  },
  transfer: {
    icon: ArrowLeftRight,
    color: colors.primary,
    background: colors.primaryLight,
  },
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  group: { gap: spacing.sm },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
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
  helperText: {
    flexShrink: 1,
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    lineHeight: 18,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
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
  inputOnCard: { backgroundColor: colors.background },
  inputError: {
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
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
  descriptionInput: {
    minHeight: 96,
    paddingTop: spacing.md,
  },
  calculatedAmount: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
  },
  calculatedPlaceholder: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },
  rateBanner: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
  },
  rateBannerTitle: {
    color: colors.primary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.semibold,
  },
  rateBannerValue: {
    color: colors.primary,
    fontSize: typography.size.lg,
    fontFamily: fonts.body.bold,
  },
  rateBannerHelper: {
    color: colors.primary,
    fontSize: typography.size.caption,
    opacity: 0.8,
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
});
