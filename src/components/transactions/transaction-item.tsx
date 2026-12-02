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

import type { workspaceCurrencyConverter } from "@/types/currency-converter";
import type { transaction } from "@/types/finances";

import { AppIcon } from "../ui/app-icon";

type TransactionItemProps = {
  item: transaction;
  accountName?: string;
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
  categoryName,
  categoryIcon,
  categoryColor,
  primaryCurrency,
  converter = null,
  onPress,
  showDate = true,
}: TransactionItemProps) {
  const accent = useWorkspaceAccent();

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

  const defaultTitle = isBalanceAdjustment
    ? "Balance adjustment"
    : isTransferOut
      ? "Transfer sent"
      : isTransferIn
        ? "Transfer received"
        : (categoryName ?? (isIncome ? "Income" : "Expense"));

  const amountColor = isPositive ? colors.success : colors.danger;

  const tileStyle = isTransfer
    ? [
        styles.iconTransfer,
        { borderColor: accent.accent, backgroundColor: colors.surface },
      ]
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
    ? amountColor
    : isTransfer
      ? accent.accentDark
      : (categoryColor ?? accent.accent);

  const secondaryAmount =
    converter && item.currency === primaryCurrency
      ? formatConvertedMoney(item.amountMinor, primaryCurrency, converter)
      : null;

  const subtitleParts = [categoryName, accountName ?? "Unknown account"];

  if (showDate) {
    subtitleParts.push(item.date);
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: accent.accentLight },
      ]}
      accessibilityRole={onPress ? "button" : undefined}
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
          {item.description || defaultTitle}
        </Text>

        <Text style={styles.subtitle} numberOfLines={2}>
          {subtitleParts.filter(Boolean).join(" · ")}
        </Text>
      </View>

      <View style={styles.amounts}>
        <Text
          style={[
            styles.amount,
            isPositive && styles.incomeText,
            isBalanceAdjustment && { color: amountColor },
          ]}
        >
          {isPositive ? "+" : "−"}
          {formatMoney(item.amountMinor, item.currency)}
        </Text>

        {secondaryAmount && (
          <Text style={styles.secondaryAmount}>
            {isPositive ? "+" : "−"}
            {secondaryAmount}
          </Text>
        )}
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
    width: 44,
    height: 44,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.md,
    justifyContent: "center",
    alignItems: "center",
  },
  iconTransfer: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    transform: [{ rotate: "-5deg" }],
  },
  details: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
  },
  title: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },
  amounts: {
    alignItems: "flex-end",
    gap: spacing.xs,
  },
  amount: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
  secondaryAmount: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },
  incomeText: {
    color: colors.success,
  },
});
