import { StyleSheet, Text, View } from "react-native";

import { Wallet } from "lucide-react-native";

import { getCountryByCode } from "@/constants/countries";
import { colors, fonts, spacing, typography } from "@/constants/theme";

import { IconTile } from "@/components/transactions/transaction-detail-row";
import { AppIcon } from "@/components/ui/app-icon";

export function TransferLeg({
  label,
  account,
  accountFallback,
  workspace,
  workspaceFallback,
  amount,
  amountColor,
}: {
  label: string;
  account?: { name: string; icon?: string | null; color?: string | null };
  accountFallback: string;
  workspace?: { name: string; country_code?: string | null };
  workspaceFallback: string;
  amount: string;
  amountColor: string;
}) {
  const flag = workspace?.country_code
    ? getCountryByCode(workspace.country_code)?.flag
    : undefined;

  return (
    <View style={styles.legRow}>
      {account ? (
        <AppIcon
          name={account.icon ?? "wallet"}
          color={account.color ?? colors.primary}
          size={40}
          iconSize={20}
          background
        />
      ) : (
        <IconTile>
          <Wallet size={20} color={colors.primary} />
        </IconTile>
      )}

      <View style={styles.flex}>
        <Text style={styles.eyebrow}>{label}</Text>

        <Text
          style={[styles.legName, !account && styles.detailValueMuted]}
          numberOfLines={1}
        >
          {account?.name ?? accountFallback}
        </Text>

        <Text style={styles.legHint} numberOfLines={1}>
          {flag ? `${flag} ` : ""}
          {workspace?.name ?? workspaceFallback}
        </Text>
      </View>

      <Text
        style={[styles.legAmount, { color: amountColor }]}
        numberOfLines={1}
      >
        {amount}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  detailValueMuted: {
    color: colors.textSecondary,
    fontFamily: fonts.body.regular,
  },
  /* Transfer legs */
  legRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },

  eyebrow: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },

  legName: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    marginTop: 2,
  },

  legHint: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    marginTop: 2,
  },

  legAmount: {
    flexShrink: 0,
    fontSize: typography.size.md,
    fontFamily: fonts.body.bold,
  },
});
