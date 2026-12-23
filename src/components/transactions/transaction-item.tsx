import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
} from "lucide-react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { formatMoney } from "@/lib/finance/calculations";
import { formatConvertedMoney } from "@/lib/finance/currency-converter";
import { formatShortDate } from "@/lib/helper/date";

import type { workspaceCurrencyConverter } from "@/types/currency-converter";
import type { transaction } from "@/types/finances";

import { AppIcon } from "../ui/app-icon";

type TransactionItemProps = {
  item: transaction;
  accountName?: string;
  accountIcon?: string | null;
  accountColor?: string | null;
  categoryName?: string;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  primaryCurrency: string;
  converter?: workspaceCurrencyConverter | null;
  onPress?: () => void;
  showDate?: boolean;
};

export function TransactionItem({
  item,
  accountName,
  accountIcon,
  accountColor,
  categoryName,
  categoryIcon,
  categoryColor,
  primaryCurrency,
  converter = null,
  onPress,
  showDate = true,
}: TransactionItemProps) {
  const accent = useWorkspaceAccent();
  const { t, i18n } = useTranslation();

  const isIncome = item.type === "income";
  const isTransferOut = item.type === "transfer_out";
  const isTransferIn = item.type === "transfer_in";
  const isBalanceAdjustment = item.type === "balance_adjustment";

  const isAdjustmentIncrease =
    isBalanceAdjustment && item.adjustmentDirection === "increase";

  const isAdjustmentDecrease =
    isBalanceAdjustment && item.adjustmentDirection === "decrease";

  const isTransfer = isTransferOut || isTransferIn;

  const isPositive = isIncome || isTransferIn || isAdjustmentIncrease;

  const Icon = isTransfer
    ? ArrowLeftRight
    : isAdjustmentIncrease
      ? TrendingUp
      : isAdjustmentDecrease
        ? TrendingDown
        : isIncome
          ? ArrowDownLeft
          : ArrowUpRight;

  const typeLabel = isBalanceAdjustment
    ? t("transactions.types.balanceAdjustment")
    : isTransferOut
      ? t("transactions.details.transferOut")
      : isTransferIn
        ? t("transactions.details.transferIn")
        : t(
            isIncome
              ? "transactions.types.income"
              : "transactions.types.expense",
          );

  const description = item.description?.trim();
  const title = description || categoryName || typeLabel;
  const account = accountName || t("transactions.details.unknownAccount");
  const date = showDate
    ? formatShortDate(
        item.date,
        i18n.language.startsWith("id") ? "id-ID" : "en-GB",
        true,
      )
    : null;

  const amountColor = isPositive ? colors.success : colors.danger;

  const tileStyle = isTransfer
    ? { backgroundColor: accent.accentLight }
    : isBalanceAdjustment
      ? {
          backgroundColor: isAdjustmentIncrease
            ? colors.successLight
            : colors.dangerLight,
        }
      : {
          backgroundColor: `${categoryColor ?? accent.accent}20`,
        };

  const iconColor = isBalanceAdjustment
    ? isAdjustmentIncrease
      ? colors.success
      : colors.danger
    : isTransfer
      ? accent.accentDark
      : (categoryColor ?? accent.accent);

  const secondaryAmount =
    converter && item.currency === primaryCurrency
      ? formatConvertedMoney(item.amountMinor, primaryCurrency, converter)
      : null;

  const amount = `${isPositive ? "+" : "−"}${formatMoney(item.amountMinor, item.currency)}`;
  const signedSecondaryAmount = secondaryAmount
    ? `${isPositive ? "+" : "−"}${secondaryAmount}`
    : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: accent.accentLight },
      ]}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={[
        title,
        typeLabel !== title ? typeLabel : null,
        categoryName && categoryName !== title ? categoryName : null,
        amount,
        signedSecondaryAmount,
        account,
        date,
      ]
        .filter(Boolean)
        .join(", ")}
    >
      <View style={[styles.icon, tileStyle]}>
        {categoryIcon && !isTransfer && !isBalanceAdjustment ? (
          <AppIcon
            name={categoryIcon}
            size={20}
            iconSize={20}
            color={iconColor}
            background={false}
          />
        ) : (
          <Icon size={20} color={iconColor} />
        )}
      </View>

      <View style={styles.details}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>

        <View style={styles.amounts}>
          <Text style={[styles.amount, { color: amountColor }]}>{amount}</Text>
          {signedSecondaryAmount && (
            <Text style={styles.secondaryAmount}>{signedSecondaryAmount}</Text>
          )}
        </View>
      </View>

      <View style={styles.accountDetails}>
        {date ? <Text style={styles.subtitle}>{date}</Text> : null}
        <View style={styles.accountRow}>
          <AppIcon
            name={accountIcon ?? "wallet"}
            color={accountColor ?? accent.accent}
            iconSize={16}
            background={false}
          />
          <Text style={styles.accountName} numberOfLines={1}>
            {account}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.lg,
    gap: spacing.md,
    marginHorizontal: -spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  icon: {
    width: 48,
    height: 48,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  details: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.regular,
  },
  amounts: {
    alignItems: "flex-start",
  },
  accountDetails: {
    alignItems: "flex-end",
    flexShrink: 1,
    maxWidth: "27%",
    gap: spacing.xs,
  },
  accountRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  accountName: {
    flexShrink: 1,
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
  },
  amount: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
  secondaryAmount: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.regular,
  },
});
