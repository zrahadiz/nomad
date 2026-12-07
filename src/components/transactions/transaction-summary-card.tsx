import { useState, type ReactNode } from "react";

import { ChevronDown } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { formatMoney } from "@/lib/finance/calculations";

import FlowStat from "../ui/flow-stat";
import { DetailRow } from "./transaction-detail-row";

type TransactionSummaryCardProps = {
  totalIncome: number;
  totalExpenses: number;
  totalTransferIn: number;
  totalTransferOut: number;
  totalAdjustmentIncrease: number;
  totalAdjustmentDecrease: number;
  netBalanceChange: number;
  currency: string;
  periodLabel: string;
  renderSecondaryAmount: (amountMinor: number) => ReactNode;
};

const getAmountColor = (value: number) => {
  if (value > 0) return colors.success;
  if (value < 0) return colors.danger;

  return colors.text;
};

const getAmountSign = (value: number) => {
  if (value > 0) return "+";
  if (value < 0) return "−";

  return "";
};

export default function TransactionSummaryCard({
  totalIncome,
  totalExpenses,
  totalTransferIn,
  totalTransferOut,
  totalAdjustmentIncrease,
  totalAdjustmentDecrease,
  netBalanceChange,
  currency,
  periodLabel,
  renderSecondaryAmount,
}: TransactionSummaryCardProps) {
  const { t } = useTranslation();
  const accent = useWorkspaceAccent();

  const [isBreakdownExpanded, setIsBreakdownExpanded] = useState(false);

  const formatAmount = (amountMinor: number) =>
    formatMoney(amountMinor, currency);

  const formatSignedAmount = (amountMinor: number) =>
    `${getAmountSign(amountMinor)} ${formatAmount(Math.abs(amountMinor))}`;

  // Net movement from transfers and balance adjustments.
  const otherNetChange =
    totalTransferIn -
    totalTransferOut +
    totalAdjustmentIncrease -
    totalAdjustmentDecrease;

  const otherMovementsLabel = t(
    "transactions.summary.transfersAndAdjustments",
    {
      defaultValue: "Transfers & adjustments",
    },
  );

  const toggleBreakdown = () => {
    setIsBreakdownExpanded((current) => !current);
  };

  return (
    <View style={styles.card}>
      <View
        pointerEvents="none"
        style={[styles.accentTab, { backgroundColor: accent.accent }]}
      />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>{t("transactions.summary.title")}</Text>

        <Text style={styles.periodLabel} numberOfLines={1}>
          {periodLabel}
        </Text>
      </View>

      {/* Primary cash flow */}
      <View style={styles.cashFlowRow}>
        <FlowStat
          label={t("transactions.summary.totalIncome")}
          direction="in"
          tone="success"
          amountColor={colors.success}
          amount={formatAmount(totalIncome)}
          secondary={renderSecondaryAmount(totalIncome)}
        />

        <FlowStat
          label={t("transactions.summary.totalExpenses")}
          direction="out"
          tone="danger"
          amountColor={colors.danger}
          amount={formatAmount(totalExpenses)}
          secondary={renderSecondaryAmount(totalExpenses)}
        />
      </View>

      {/* Other movements */}
      <View style={styles.movementsSection}>
        <Pressable
          onPress={toggleBreakdown}
          accessibilityRole="button"
          accessibilityState={{ expanded: isBreakdownExpanded }}
          accessibilityLabel={otherMovementsLabel}
          style={({ pressed }) => [
            styles.expandableRow,
            pressed && styles.pressed,
          ]}
        >
          <FlowStat
            direction="transfer"
            tone="neutral"
            label={otherMovementsLabel}
            amount={
              otherNetChange === 0
                ? formatAmount(0)
                : formatSignedAmount(otherNetChange)
            }
            amountColor={getAmountColor(otherNetChange)}
            secondary={renderSecondaryAmount(Math.abs(otherNetChange))}
            trailing={
              <View
                style={[
                  styles.chevronContainer,
                  { backgroundColor: accent.accentLight },
                  isBreakdownExpanded && styles.chevronExpanded,
                ]}
              >
                <ChevronDown
                  size={14}
                  color={accent.accentDark}
                  strokeWidth={2.2}
                />
              </View>
            }
          />
        </Pressable>

        {isBreakdownExpanded && (
          <View style={[styles.breakdown, { borderLeftColor: accent.accent }]}>
            <DetailRow
              compact
              label={t("transactions.summary.transferIn")}
              value={`+ ${formatAmount(totalTransferIn)}`}
              valueColor={colors.success}
              secondary={renderSecondaryAmount(totalTransferIn)}
            />

            <DetailRow
              compact
              label={t("transactions.summary.transferOut")}
              value={`− ${formatAmount(totalTransferOut)}`}
              valueColor={colors.danger}
              secondary={renderSecondaryAmount(totalTransferOut)}
            />

            <DetailRow
              compact
              label={t("transactions.summary.adjustmentIncrease")}
              value={`+ ${formatAmount(totalAdjustmentIncrease)}`}
              valueColor={colors.success}
              secondary={renderSecondaryAmount(totalAdjustmentIncrease)}
            />

            <DetailRow
              compact
              label={t("transactions.summary.adjustmentDecrease")}
              value={`− ${formatAmount(totalAdjustmentDecrease)}`}
              valueColor={colors.danger}
              secondary={renderSecondaryAmount(totalAdjustmentDecrease)}
            />
          </View>
        )}
      </View>

      {/* Net balance change */}
      <View style={styles.netChangeSection}>
        <View style={styles.netChangeDivider} />

        <View style={styles.netChangeContent}>
          <Text style={styles.netChangeLabel}>
            {t("transactions.summary.netBalanceChange")}
          </Text>

          <Text
            style={[
              styles.netChangeAmount,
              { color: getAmountColor(netBalanceChange) },
            ]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {getAmountSign(netBalanceChange)}
            {formatAmount(Math.abs(netBalanceChange))}
          </Text>

          {renderSecondaryAmount(Math.abs(netBalanceChange))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },

  accentTab: {
    position: "absolute",
    top: 0,
    left: spacing.lg,
    width: 36,
    height: 4,
    borderBottomLeftRadius: radius.sm,
    borderBottomRightRadius: radius.sm,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  title: {
    flex: 1,
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  periodLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
  },

  cashFlowRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.lg,
  },

  movementsSection: {
    gap: spacing.sm,
  },

  expandableRow: {
    borderRadius: radius.md,
  },

  pressed: {
    opacity: 0.7,
  },

  chevronContainer: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  chevronExpanded: {
    transform: [{ rotate: "180deg" }],
  },

  breakdown: {
    marginLeft: 13,
    paddingLeft: spacing.sm,
    borderLeftWidth: 2,
    gap: spacing.xs,
  },

  netChangeSection: {
    gap: spacing.sm,
  },

  netChangeDivider: {
    height: 1,
    backgroundColor: colors.border,
  },

  netChangeContent: {
    alignItems: "flex-start",
    gap: spacing.xs,
  },

  netChangeLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  netChangeAmount: {
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
  },
});
