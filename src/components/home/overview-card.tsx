// src/components/home/overview-card.tsx

import { useState, type ReactNode } from "react";

import {
  ChevronRight,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type TextStyle,
} from "react-native";

import { DetailRow } from "@/components/transactions/transaction-detail-row";
import { BottomSheetModal } from "@/components/ui/bottom-modal";
import { CountUpText } from "@/components/ui/count-up-text";
import { FadeSlideIn } from "@/components/ui/fade-slide-in";
import FlowStat from "@/components/ui/flow-stat";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { getCountryFlag } from "@/lib/helper/get-country-flag";

const ON_ACCENT_MUTED = "rgba(255,255,255,0.8)";

type MonthStats = {
  income: number;
  expenses: number;
  transferIn: number;
  transferOut: number;
  adjustmentIncrease: number;
  adjustmentDecrease: number;
};

type OverviewCardProps = {
  /** Animated background color of the hero (the workspace accent). */
  heroColor: Animated.AnimatedInterpolation<string> | string;
  workspaceId: string | null | undefined;
  countryCode?: string | null;
  currency: string;
  totalBalanceMinor: number;
  monthStats: MonthStats;
  /** How much the total balance changed this month (can be negative). */
  netBalanceChangeMinor: number;
  formatCurrency: (amountMinor: number) => string;
  /** Returns the converted amount, or null when there is no converter. */
  renderSecondaryAmount: (
    amountMinor: number,
    textStyle?: TextStyle,
  ) => ReactNode;
};

const getAmountSign = (amount: number) =>
  amount > 0 ? "+" : amount < 0 ? "−" : "";

const formatSignedAmount = (
  amount: number,
  formatCurrency: (amountMinor: number) => string,
) => {
  const sign = getAmountSign(amount);
  const formattedAmount = formatCurrency(Math.abs(amount));

  return sign ? `${sign} ${formattedAmount}` : formattedAmount;
};

export function OverviewCard({
  heroColor,
  workspaceId,
  countryCode,
  currency,
  totalBalanceMinor,
  monthStats,
  netBalanceChangeMinor,
  formatCurrency,
  renderSecondaryAmount,
}: OverviewCardProps) {
  const { t } = useTranslation();

  const [detailsOpen, setDetailsOpen] = useState(false);

  // Income - Expenses = Kept
  const keptAmount = monthStats.income - monthStats.expenses;

  const getAmountColor = (amount: number) =>
    amount > 0 ? colors.success : amount < 0 ? colors.danger : colors.text;

  // Transfers and adjustments also affect the total balance.
  const otherBalanceMovements =
    monthStats.transferIn -
    monthStats.transferOut +
    monthStats.adjustmentIncrease -
    monthStats.adjustmentDecrease;

  const BalanceChangeIcon =
    netBalanceChangeMinor < 0 ? TrendingDown : TrendingUp;

  const transfersAndAdjustmentsLabel = t(
    "home.cashFlow.transfersAndAdjustments",
    { defaultValue: "Transfers & adjustments" },
  );

  return (
    <View style={styles.card}>
      {/* Balance hero */}
      <Animated.View style={[styles.hero, { backgroundColor: heroColor }]}>
        <View
          style={styles.countryWatermark}
          pointerEvents="none"
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={styles.countryWatermarkText}>
            {getCountryFlag(countryCode ?? "")}
          </Text>
        </View>

        <View style={styles.heroHeader}>
          <View style={styles.heroTitle}>
            <Wallet size={16} color={ON_ACCENT_MUTED} />
            <Text style={styles.heroLabel}>{t("home.totalBalance")}</Text>
          </View>

          <View style={styles.currencyPill}>
            <Text style={styles.currencyPillText}>{currency}</Text>
          </View>
        </View>

        <CountUpText
          style={styles.heroAmount}
          numberOfLines={1}
          adjustsFontSizeToFit
          value={totalBalanceMinor}
          format={formatCurrency}
          resetKey={workspaceId}
        />

        {renderSecondaryAmount(totalBalanceMinor, styles.heroSecondary)}

        {netBalanceChangeMinor !== 0 && (
          <View
            style={styles.balanceChangeChip}
            accessible
            accessibilityLabel={`${formatSignedAmount(
              netBalanceChangeMinor,
              formatCurrency,
            )}, ${t("home.cashFlow.thisMonth")}`}
          >
            <BalanceChangeIcon size={14} color={colors.textOnPrimary} />

            <Text style={styles.balanceChangeText}>
              {formatSignedAmount(netBalanceChangeMinor, formatCurrency)}
              {"  ·  "}
              {t("home.cashFlow.thisMonth")}
            </Text>
          </View>
        )}

        <Text style={styles.heroCaption}>{t("home.acrossAccounts")}</Text>
      </Animated.View>

      {/* Monthly cash flow */}
      <FadeSlideIn style={styles.cashFlowSection} triggerKey={workspaceId}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{t("home.cashFlow.title")}</Text>

          <Text style={styles.periodPillText}>
            {t("home.cashFlow.thisMonth")}
          </Text>
        </View>

        {/* Income - Expenses = Kept */}
        <View style={styles.cashFlowBreakdown}>
          <FlowStat
            alignment="split"
            direction="in"
            tone="success"
            label={t("home.cashFlow.income")}
            amount={formatSignedAmount(monthStats.income, formatCurrency)}
            amountColor={colors.success}
            secondary={renderSecondaryAmount(
              monthStats.income,
              styles.secondaryText,
            )}
          />

          <FlowStat
            alignment="split"
            direction="out"
            tone="danger"
            label={t("home.cashFlow.expenses")}
            amount={`− ${formatCurrency(monthStats.expenses)}`}
            amountColor={colors.danger}
            secondary={renderSecondaryAmount(
              monthStats.expenses,
              styles.secondaryText,
            )}
          />

          <View style={styles.cashFlowDivider} />

          <View style={styles.keptRow}>
            <View style={styles.keptLabelContainer}>
              <Text style={styles.keptLabel}>
                {t("home.cashFlow.kept", {
                  defaultValue: "Kept",
                })}
              </Text>

              <Text style={styles.keptDescription}>
                {t("home.cashFlow.keptHint", {
                  defaultValue: "Income minus expenses",
                })}
              </Text>
            </View>

            <View style={styles.keptAmountContainer}>
              <Text
                style={[
                  styles.keptAmount,
                  { color: getAmountColor(keptAmount) },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatSignedAmount(keptAmount, formatCurrency)}
              </Text>

              {renderSecondaryAmount(
                Math.abs(keptAmount),
                styles.secondaryText,
              )}
            </View>
          </View>
        </View>

        {/* Transfers and adjustments summary */}
        <Pressable
          onPress={() => setDetailsOpen(true)}
          accessibilityRole="button"
          accessibilityLabel={transfersAndAdjustmentsLabel}
          style={({ pressed }) => [
            styles.movementsRow,
            pressed && styles.movementsRowPressed,
          ]}
        >
          <Text style={styles.movementsLabel} numberOfLines={1}>
            {transfersAndAdjustmentsLabel}
          </Text>

          <View style={styles.movementsValue}>
            <View style={styles.movementsAmountContainer}>
              <Text
                style={[
                  styles.movementsAmount,
                  { color: getAmountColor(otherBalanceMovements) },
                ]}
                numberOfLines={1}
              >
                {formatSignedAmount(otherBalanceMovements, formatCurrency)}
              </Text>

              {renderSecondaryAmount(
                Math.abs(otherBalanceMovements),
                styles.secondaryText,
              )}
            </View>

            <ChevronRight size={18} color={colors.textSecondary} />
          </View>
        </Pressable>
      </FadeSlideIn>

      {/* Transfers and adjustments details */}
      <BottomSheetModal
        visible={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title={transfersAndAdjustmentsLabel}
        subtitle={t("home.cashFlow.thisMonth")}
      >
        <View style={styles.detailsSheet}>
          <Text style={styles.detailsGroupTitle}>
            {t("home.cashFlow.transfers", {
              defaultValue: "Transfers",
            })}
          </Text>

          <DetailRow
            label={t("home.cashFlow.transferIn")}
            value={`+ ${formatCurrency(monthStats.transferIn)}`}
            valueColor={colors.success}
            secondary={renderSecondaryAmount(
              monthStats.transferIn,
              styles.secondaryText,
            )}
            compact
          />

          <DetailRow
            label={t("home.cashFlow.transferOut")}
            value={`− ${formatCurrency(monthStats.transferOut)}`}
            valueColor={colors.danger}
            secondary={renderSecondaryAmount(
              monthStats.transferOut,
              styles.secondaryText,
            )}
            compact
          />

          <View style={styles.detailsDivider} />

          <Text style={styles.detailsGroupTitle}>
            {t("home.cashFlow.balanceAdjustments")}
          </Text>

          <DetailRow
            label={t("home.cashFlow.adjustmentIncrease")}
            value={`+ ${formatCurrency(monthStats.adjustmentIncrease)}`}
            valueColor={colors.success}
            secondary={renderSecondaryAmount(
              monthStats.adjustmentIncrease,
              styles.secondaryText,
            )}
            compact
          />

          <DetailRow
            label={t("home.cashFlow.adjustmentDecrease")}
            value={`− ${formatCurrency(monthStats.adjustmentDecrease)}`}
            valueColor={colors.danger}
            secondary={renderSecondaryAmount(
              monthStats.adjustmentDecrease,
              styles.secondaryText,
            )}
            compact
          />
        </View>
      </BottomSheetModal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },

  // Balance hero
  hero: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
    overflow: "hidden",
  },

  countryWatermark: {
    position: "absolute",
    right: -18,
    bottom: -40,
    opacity: 0.12,
    transform: [{ rotate: "-12deg" }],
  },

  countryWatermarkText: {
    fontSize: 150,
    lineHeight: 170,
  },

  heroHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  heroTitle: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },

  heroLabel: {
    color: ON_ACCENT_MUTED,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
    letterSpacing: 1,
  },

  currencyPill: {
    backgroundColor: colors.onPrimarySubtle,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },

  currencyPillText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  heroAmount: {
    color: colors.textOnPrimary,
    fontSize: typography.size.xxxl + 4,
    fontFamily: fonts.display.bold,
    letterSpacing: -0.5,
    marginTop: spacing.lg,
  },

  heroSecondary: {
    color: ON_ACCENT_MUTED,
    fontSize: typography.size.sm,
    marginTop: spacing.xs,
  },

  balanceChangeChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs + 2,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimarySubtle,
  },

  balanceChangeText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.bold,
  },

  heroCaption: {
    color: ON_ACCENT_MUTED,
    fontSize: typography.size.caption,
    marginTop: spacing.md,
    opacity: 0.85,
  },

  // Monthly cash flow
  cashFlowSection: {
    padding: spacing.lg,
    gap: spacing.md,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  periodPillText: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  cashFlowBreakdown: {
    gap: spacing.xs,
  },

  secondaryText: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  cashFlowDivider: {
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.text,
    opacity: 0.85,
    marginVertical: spacing.xs,
  },

  keptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },

  keptLabelContainer: {
    gap: 2,
  },

  keptLabel: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.bold,
  },

  keptDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  keptAmountContainer: {
    flex: 1,
    alignItems: "flex-end",
  },

  keptAmount: {
    fontSize: typography.size.xl - 2,
    fontFamily: fonts.display.bold,
  },

  // Transfers and adjustments summary
  movementsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  movementsRowPressed: {
    opacity: 0.6,
  },

  movementsLabel: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },

  movementsValue: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },

  movementsAmountContainer: {
    alignItems: "flex-end",
  },

  movementsAmount: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.bold,
  },

  // Details bottom sheet
  detailsSheet: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },

  detailsGroupTitle: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },

  detailsDivider: {
    height: 1,
    backgroundColor: colors.border,
  },
});
