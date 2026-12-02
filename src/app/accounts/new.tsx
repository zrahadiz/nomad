import {
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";

import { useRouter } from "expo-router";
import { AlertTriangle, Info, Plus } from "lucide-react-native";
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

import { AccountColorPicker } from "@/components/accounts/account-color-picker";
import { AccountIconPicker } from "@/components/accounts/account-icon-picker";
import { AmountInput } from "@/components/forms/amount-input";
import { SafeScreen } from "@/components/layout/safe-screen";
import { AppIcon } from "@/components/ui/app-icon";

import {
  accountColors,
  accountIcons,
  type accountIconName,
} from "@/constants/account-options";
import {
  colors,
  fonts,
  radius,
  spacing,
  typography,
  type WorkspaceAccent,
} from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { formatMoney } from "@/lib/finance/calculations";
import {
  getCurrencyDecimalDigits,
  parseAmountToMinor,
} from "@/lib/finance/currency";
import { isValidCurrencyAmountInput } from "@/lib/finance/currency-input";

import { useFinanceStore } from "@/stores/use-finance-store";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import type { accountType } from "@/types/finances";

import { feedback } from "@/lib/helper/feedback";

type FieldAnchor = "name" | "balance";

export default function NewAccountScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const [name, setName] = useState("");
  const [type, setType] = useState<accountType>("bank");
  const [icon, setIcon] = useState<accountIconName>("wallet");
  const [color, setColor] = useState<string>(accountColors[0]);
  const [openingBalance, setOpeningBalance] = useState("");
  const [saving, setSaving] = useState(false);

  // Inline validation: one message per field, shown under that field.
  const [errors, setErrors] = useState<Partial<Record<FieldAnchor, string>>>(
    {},
  );
  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const fieldY = useRef<Partial<Record<FieldAnchor, number>>>({});

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

  const clearError = (field: FieldAnchor) => {
    setErrors((current) => {
      if (!current[field]) return current;

      const next = { ...current };
      delete next[field];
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

  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );

  const addAccount = useFinanceStore((state) => state.addAccount);

  const workspace = workspaces.find((item) => item.id === activeWorkspaceId);
  const currency = workspace?.currency_code ?? "MYR";
  const decimalDigits = getCurrencyDecimalDigits(currency);

  const accountTypeOptions: { label: string; value: accountType }[] = [
    { label: t("accounts.list.typeCash"), value: "cash" },
    { label: t("accounts.list.typeBank"), value: "bank" },
    { label: t("accounts.list.typeEwallet"), value: "e-wallet" },
    { label: t("accounts.list.typeOther"), value: "other" },
  ];

  const selectedIconLabel = useMemo(
    () => accountIcons.find((item) => item.name === icon)?.label ?? "Account",
    [icon],
  );

  const parsedBalance = parseAmountToMinor(openingBalance, currency);

  const previewBalance =
    parsedBalance !== null
      ? formatMoney(parsedBalance, currency)
      : formatMoney(0, currency);

  const typeLabel =
    accountTypeOptions.find((item) => item.value === type)?.label ?? "";

  const trimmedName = name.trim();
  const saveDisabled = saving || !workspace;

  const handleOpeningBalanceChange = (value: string) => {
    if (isValidCurrencyAmountInput(value, currency)) {
      setOpeningBalance(value);
      clearError("balance");
    }
  };

  const handleSave = async () => {
    if (!workspace) {
      feedback.alert(
        t("accounts.create.alerts.noWorkspaceTitle"),
        t("accounts.create.alerts.noWorkspaceMessage"),
      );
      return;
    }

    const nextErrors: Partial<Record<FieldAnchor, string>> = {};

    if (!trimmedName) {
      nextErrors.name = t("accounts.create.alerts.nameRequiredMessage");
    }

    if (parsedBalance === null) {
      nextErrors.balance = t("accounts.create.alerts.invalidBalanceMessage", {
        decimalDigits,
      });
    }

    setErrors(nextErrors);

    if (nextErrors.name || nextErrors.balance) {
      scrollToAnchor(nextErrors.name ? "name" : "balance");
      return;
    }

    // Already validated above; this check only narrows the types.
    if (parsedBalance === null) return;

    try {
      setSaving(true);

      await addAccount({
        workspaceId: workspace.id,
        name: trimmedName,
        type,
        currency,
        initialBalanceMinor: parsedBalance,
        icon,
        color,
      });

      feedback.toast(t("accounts.create.alerts.successTitle"), {
        tone: "success",
      });
      router.back();
    } catch (error) {
      feedback.alert(
        t("accounts.create.alerts.failureTitle"),
        error instanceof Error
          ? error.message
          : t("accounts.create.alerts.failureMessage"),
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
            {/* 2. Name */}
            <View style={styles.group} onLayout={trackAnchor("name")}>
              <Text style={styles.sectionTitle}>
                {t("accounts.create.accountName")}
              </Text>

              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  clearError("name");
                }}
                placeholder={t("accounts.create.namePlaceholder")}
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, errors.name && styles.inputError]}
                maxLength={40}
                autoCapitalize="words"
                returnKeyType="next"
              />
              <FieldError message={errors.name} />
            </View>

            {/* 3. Type */}
            <View style={styles.group}>
              <Text style={styles.sectionTitle}>
                {t("accounts.create.accountType")}
              </Text>

              <SegmentedControl
                options={accountTypeOptions}
                value={type}
                onChange={setType}
                accent={accent}
              />
            </View>

            {/* 4. Appearance */}
            <View style={styles.group}>
              <Text style={styles.sectionTitle}>
                {t("accounts.create.appearance")}
              </Text>

              <View style={[styles.card, styles.cardPadded]}>
                <Text style={styles.cardLabel}>
                  {t("accounts.create.chooseIcon")}
                </Text>

                <AccountIconPicker
                  value={icon}
                  color={color}
                  onChange={setIcon}
                />

                <View style={styles.divider} />

                <Text style={styles.cardLabel}>
                  {t("accounts.create.chooseColor")}
                </Text>

                <AccountColorPicker value={color} onChange={setColor} />
              </View>
            </View>

            {/* 5. Opening balance */}
            <View onLayout={trackAnchor("balance")}>
              <FormCard
                title={t("accounts.create.openingBalance")}
                currency={currency}
                accent={accent}
                error={!!errors.balance}
              >
                <AmountInput
                  value={openingBalance}
                  onChangeText={handleOpeningBalanceChange}
                  currency={currency}
                  placeholder="0"
                  placeholderTextColor={colors.textSecondary}
                  style={styles.amountInput}
                  returnKeyType="done"
                />

                <FieldError message={errors.balance} />

                <Text style={styles.helperText}>
                  {t("accounts.create.preview", { amount: previewBalance })}
                </Text>

                <Text style={styles.helperText}>
                  {t("accounts.create.balanceHelper", {
                    decimalDigits,
                    currency,
                  })}
                </Text>

                <View style={styles.divider} />

                <View style={styles.noteRow}>
                  <Info size={14} color={colors.textSecondary} />

                  <Text style={styles.helperText}>
                    {t("accounts.create.currencyNote", { currency })}
                  </Text>
                </View>
              </FormCard>
            </View>

            {/* 1. Live preview */}
            <View style={styles.group}>
              <Text style={styles.sectionTitle}>
                {t("accounts.create.accountPreview")}
              </Text>

              <View style={styles.previewCard}>
                <AppIcon
                  name={icon}
                  color={color}
                  size={56}
                  iconSize={26}
                  background
                />
                <View style={styles.flex}>
                  <Text
                    style={[
                      styles.previewName,
                      !trimmedName && styles.previewNamePlaceholder,
                    ]}
                    numberOfLines={1}
                  >
                    {trimmedName || t("accounts.create.accountNameFallback")}
                  </Text>

                  <Text style={styles.previewType} numberOfLines={1}>
                    {t("accounts.create.selectedIconAndType", {
                      icon: selectedIconLabel,
                      type: typeLabel,
                    })}
                  </Text>
                </View>

                <View style={styles.previewBalanceContainer}>
                  <Text style={styles.previewBalanceLabel}>
                    {t("accounts.create.openingBalance")}
                  </Text>

                  <Text style={styles.previewBalance} numberOfLines={1}>
                    {previewBalance}
                  </Text>
                </View>
              </View>
            </View>
          </KeyboardAwareScrollView>

          {/* Save: always visible, outside the scroll area */}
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
                <ActivityIndicator size="small" color={accent.onAccent} />
              ) : (
                <Plus size={20} color={accent.onAccent} />
              )}

              <Text style={[styles.saveButtonText, { color: accent.onAccent }]}>
                {saving
                  ? t("accounts.create.creatingAccount")
                  : t("accounts.create.createAccount")}
              </Text>
            </Pressable>
          </View>
        </View>
      </WorkspaceGate>
    </SafeScreen>
  );
}

/* -------------------------------------------------------------------------- */
/* Presentational pieces                                                       */
/* -------------------------------------------------------------------------- */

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

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accent,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
  accent: WorkspaceAccent;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[
              styles.segment,
              selected && { backgroundColor: accent.accentLight },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                selected && [
                  styles.segmentTextSelected,
                  { color: accent.accentDark },
                ],
              ]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function FormCard({
  title,
  currency,
  accent,
  error,
  children,
}: {
  title: string;
  currency?: string;
  accent: WorkspaceAccent;
  error?: boolean;
  children: ReactNode;
}) {
  return (
    <View style={[styles.card, styles.cardPadded, error && styles.cardError]}>
      <View style={styles.formCardHeader}>
        <Text style={styles.cardLabel}>{title}</Text>

        {currency ? (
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
        ) : null}
      </View>

      {children}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Styles                                                                      */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  flex: {
    flex: 1,
  },

  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },

  group: {
    gap: spacing.sm,
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  /* Preview */
  previewCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  previewName: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  previewNamePlaceholder: {
    color: colors.textSecondary,
    fontFamily: fonts.body.regular,
  },

  previewType: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    marginTop: 2,
  },

  previewBalanceContainer: {
    flexShrink: 0,
    maxWidth: "40%",
    alignItems: "flex-end",
    gap: 2,
  },

  previewBalanceLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  previewBalance: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  /* Inputs */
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

  inputError: {
    borderColor: colors.danger,
  },

  cardError: {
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
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
    lineHeight: 18,
  },

  /* Segmented control */
  segmented: {
    flexDirection: "row",
    gap: spacing.xs,
    padding: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },

  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
  },

  segmentText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
  },

  segmentTextSelected: {
    color: colors.primary,
    fontFamily: fonts.body.semibold,
  },

  /* Cards */
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },

  cardPadded: {
    padding: spacing.md,
    gap: spacing.md,
  },

  cardLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
  },

  formCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  /* Amount */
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

  /* Save bar */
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

  disabledButton: {
    opacity: 0.5,
  },

  saveButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
});
