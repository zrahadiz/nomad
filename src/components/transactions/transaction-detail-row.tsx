import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";
import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

type DetailRowProps = {
  leading?: ReactNode;
  label: string;
  value: string;
  valueColor?: string;
  secondary?: ReactNode;
  muted?: boolean;
  compact?: boolean;
};

export function DetailRow({
  leading,
  label,
  value,
  valueColor,
  secondary,
  muted = false,
  compact = false,
}: DetailRowProps) {
  return (
    <View style={[styles.detailRow, compact && styles.detailRowCompact]}>
      {leading}

      <View style={styles.flex}>
        <Text style={styles.detailLabel} numberOfLines={1}>
          {label}
        </Text>

        <Text
          style={[
            styles.detailValue,
            muted && styles.detailValueMuted,
            valueColor ? { color: valueColor } : undefined,
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>

        {secondary}
      </View>
    </View>
  );
}

type IconTileProps = {
  children: ReactNode;
  background?: string;
};

export function IconTile({
  children,
  background,
}: IconTileProps) {
  const accent = useWorkspaceAccent();
  return (
    <View style={[styles.iconTile, { backgroundColor: background ?? accent.accentLight }]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },

  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },

  detailRowCompact: {
    paddingVertical: spacing.xs,
    paddingHorizontal: 0,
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
