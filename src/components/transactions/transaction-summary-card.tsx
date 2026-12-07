import { StyleSheet, Text, View } from "react-native";

import { useTranslation } from "react-i18next";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { formatMoney } from "@/lib/finance/calculations";

import FlowStat from "@/components/ui/flow-stat";

type TransactionSummaryCardProps = {
  totalIncome: number;
  totalExpenses: number;
  totalTransferIn: number;
  totalTransferOut: number;
  totalAdjustmentIncrease: number;
  totalAdjustmentDecrease: number;
  netBalanceChange: number;
  currency: string;
  renderSecondaryAmount: (amountMinor: number) => React.ReactNode;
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
  renderSecondaryAmount,
}: TransactionSummaryCardProps) {
  const { t } = useTranslation();
  const accent = useWorkspaceAccent();

  const netSign = netBalanceChange > 0 ? "+" : netBalanceChange < 0 ? "−" : "";

  return (
    <View style={styles.summaryCard}>
      <View
        pointerEvents="none"
        style={[styles.accentTab, { backgroundColor: accent.accent }]}
      />

      <View style={styles.summaryHeader}>
        <Text style={styles.summaryTitle}>
          {t("transactions.summary.title")}
        </Text>
        <Text style={styles.summaryCaption}>
          {t("transactions.summary.allTime")}
        </Text>
      </View>

      {/* Income and expenses */}
      <View style={styles.flowRow}>
        <FlowStat
          label={t("transactions.summary.totalIncome")}
          direction="in"
          tone="success"
          amountColor={colors.success}
          amount={formatMoney(totalIncome, currency)}
          secondary={renderSecondaryAmount(totalIncome)}
        />

        <FlowStat
          label={t("transactions.summary.totalExpenses")}
          direction="out"
          tone="danger"
          amountColor={colors.danger}
          amount={formatMoney(totalExpenses, currency)}
          secondary={renderSecondaryAmount(totalExpenses)}
        />
      </View>

      <View style={styles.divider} />

      {/* Transfers */}
      <View style={styles.flowRow}>
        <FlowStat
          label={t("transactions.summary.transferIn")}
          direction="in"
          tone="neutral"
          amountColor={colors.text}
          amount={`+ ${formatMoney(totalTransferIn, currency)}`}
          secondary={renderSecondaryAmount(totalTransferIn)}
        />

        <FlowStat
          label={t("transactions.summary.transferOut")}
          direction="out"
          tone="neutral"
          amountColor={colors.text}
          amount={`- ${formatMoney(totalTransferOut, currency)}`}
          secondary={renderSecondaryAmount(totalTransferOut)}
        />
      </View>

      <View style={styles.divider} />

      {/* Balance adjustments */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>
          {t("transactions.summary.balanceAdjustments")}
        </Text>

        <View style={styles.flowRow}>
          <FlowStat
            label={t("transactions.summary.adjustmentIncrease")}
            direction="in"
            tone="neutral"
            amountColor={colors.text}
            amount={`+ ${formatMoney(totalAdjustmentIncrease, currency)}`}
            secondary={renderSecondaryAmount(totalAdjustmentIncrease)}
          />

          <FlowStat
            label={t("transactions.summary.adjustmentDecrease")}
            direction="out"
            tone="neutral"
            amountColor={colors.text}
            amount={`- ${formatMoney(totalAdjustmentDecrease, currency)}`}
            secondary={renderSecondaryAmount(totalAdjustmentDecrease)}
          />
        </View>
      </View>

      <View style={styles.divider} />

      {/* Net balance change */}
      <View style={styles.netChange}>
        <View style={styles.netChangeText}>
          <Text style={styles.netChangeLabel}>
            {t("transactions.summary.netBalanceChange")}
          </Text>
          <Text style={styles.netChangeCaption}>
            {t("transactions.summary.netBalanceChangeDescription")}
          </Text>
        </View>

        <View style={styles.netChangeAmount}>
          <Text
            style={[
              styles.netChangeValue,
              {
                color:
                  netBalanceChange > 0
                    ? colors.success
                    : netBalanceChange < 0
                      ? colors.danger
                      : colors.text,
              },
            ]}
          >
            {netSign}
            {formatMoney(Math.abs(netBalanceChange), currency)}
          </Text>

          {renderSecondaryAmount(Math.abs(netBalanceChange))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.lg,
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

  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  summaryTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  summaryCaption: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },

  flowRow: {
    flexDirection: "row",
    gap: spacing.lg,
  },

  section: {
    gap: spacing.md,
  },

  sectionLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.semibold,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },

  netChange: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },

  netChangeText: {
    flex: 1,
    gap: spacing.xs,
  },

  netChangeLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  netChangeCaption: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  netChangeAmount: {
    alignItems: "flex-end",
  },

  netChangeValue: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.bold,
  },
});
