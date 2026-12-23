import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import {
  colors,
  fonts,
  radius,
  spacing,
  typography,
  type WorkspaceAccent,
} from "@/constants/theme";

type AccountFormCardProps = {
  title: string;
  currency?: string;
  accent: WorkspaceAccent;
  error?: boolean;
  cornerRadius?: number;
  children: ReactNode;
};

export function AccountFormCard({
  title,
  currency,
  accent,
  error,
  cornerRadius = radius.lg,
  children,
}: AccountFormCardProps) {
  return (
    <View
      style={[styles.card, { borderRadius: cornerRadius }, error && styles.error]}
    >
      <View style={styles.header}>
        <Text style={styles.label}>{title}</Text>
        {currency ? (
          <View
            style={[
              styles.currencyChip,
              { backgroundColor: accent.accentLight },
            ]}
          >
            <Text style={[styles.currencyText, { color: accent.accentDark }]}>
              {currency}
            </Text>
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
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    padding: spacing.md,
    gap: spacing.md,
  },
  error: { borderColor: colors.danger },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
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
  currencyText: {
    color: colors.primary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },
});
