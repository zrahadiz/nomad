import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";
import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

type TransactionFormCardProps = {
  title: string;
  currency?: string;
  children: ReactNode;
};

export function TransactionFormCard({
  title,
  currency,
  children,
}: TransactionFormCardProps) {
  const accent = useWorkspaceAccent();
  return (
    <View style={[styles.card, styles.formCard]}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        {currency ? (
          <View style={[styles.currencyChip, { backgroundColor: accent.accentLight }]}>
            <Text style={[styles.currencyChipText, { color: accent.accentDark }]}>{currency}</Text>
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  formCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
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
});
