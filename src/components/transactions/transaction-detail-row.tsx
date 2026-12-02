import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

type DetailRowProps = {
  leading: ReactNode;
  label: string;
  value: string;
  muted?: boolean;
};

type IconTileProps = {
  children: ReactNode;
  background?: string;
};

export function DetailRow({
  leading,
  label,
  value,
  muted = false,
}: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      {leading}

      <View style={styles.flex}>
        <Text style={styles.detailLabel}>{label}</Text>

        <Text style={[styles.detailValue, muted && styles.detailValueMuted]}>
          {value}
        </Text>
      </View>
    </View>
  );
}

export function IconTile({
  children,
  background = colors.primaryLight,
}: IconTileProps) {
  return (
    <View style={[styles.iconTile, { backgroundColor: background }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },

  iconTile: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },

  detailLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },

  detailValue: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.medium,
    marginTop: 2,
  },

  detailValueMuted: {
    color: colors.textSecondary,
    fontFamily: fonts.body.regular,
  },
});
