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
  currency: string;
  renderSecondaryAmount: (amountMinor: number) => React.ReactNode;
};

export default function TransactionSummaryCard({
  totalIncome,
  totalExpenses,
  totalTransferIn,
  totalTransferOut,
  currency,
  renderSecondaryAmount,
}: TransactionSummaryCardProps) {
  const { t } = useTranslation();
  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

  return (
    <View style={styles.summaryCard}>
      {/* Brand: small accent tab on the top edge */}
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

      <View style={styles.flowRow}>
        <FlowStat
          label={t("transactions.summary.transferIn")}
          direction="in"
          tone="neutral"
          amountColor={colors.text}
          amount={formatMoney(totalTransferIn, currency)}
          secondary={renderSecondaryAmount(totalTransferIn)}
        />

        <FlowStat
          label={t("transactions.summary.transferOut")}
          direction="out"
          tone="neutral"
          amountColor={colors.text}
          amount={formatMoney(totalTransferOut, currency)}
          secondary={renderSecondaryAmount(totalTransferOut)}
        />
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

  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
