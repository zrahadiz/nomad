import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";
import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

type TransactionSectionHeaderProps = {
  title: string;
  icon?: ReactNode;
  iconBackground?: string;
};

export function TransactionSectionHeader({
  title,
  icon,
  iconBackground,
}: TransactionSectionHeaderProps) {
  const accent = useWorkspaceAccent();
  return (
    <View style={styles.container}>
      {icon ? (
        <View
          style={[
            styles.iconContainer,
            { backgroundColor: iconBackground ?? accent.accentLight },
          ]}
        >
          {icon}
        </View>
      ) : null}
      <Text style={styles.title}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  iconContainer: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
});
