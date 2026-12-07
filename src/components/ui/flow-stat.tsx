import { type ReactNode } from "react";

import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
} from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

type FlowStatProps = {
  label: string;
  amount: string;
  amountColor: string;
  direction: "in" | "out" | "transfer";
  tone: "success" | "danger" | "neutral";
  secondary?: ReactNode;
  trailing?: ReactNode;
  alignment?: "stacked" | "split";
};

export default function FlowStat({
  label,
  amount,
  amountColor,
  direction,
  tone,
  secondary,
  trailing,
  alignment = "stacked",
}: FlowStatProps) {
  const iconColor =
    tone === "success"
      ? colors.success
      : tone === "danger"
        ? colors.danger
        : colors.textSecondary;

  const bubbleColor =
    tone === "success"
      ? colors.successLight
      : tone === "danger"
        ? colors.dangerLight
        : colors.background;

  return (
    <View style={styles.flowStat}>
      <View style={[styles.flowIcon, { backgroundColor: bubbleColor }]}>
        {direction === "in" ? (
          <ArrowDownLeft size={16} color={iconColor} />
        ) : direction === "out" ? (
          <ArrowUpRight size={16} color={iconColor} />
        ) : (
          <ArrowLeftRight size={16} color={iconColor} />
        )}
      </View>

      <View
        style={[
          styles.flowStatText,
          alignment === "split" && styles.flowStatTextSplit,
        ]}
      >
        <View style={styles.flowStatInfo}>
          <Text style={styles.flowLabel} numberOfLines={1}>
            {label}
          </Text>

          {alignment === "stacked" && (
            <>
              <Text
                style={[styles.flowAmount, { color: amountColor }]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {amount}
              </Text>

              {secondary}
            </>
          )}
        </View>

        {alignment === "split" && (
          <View style={styles.flowStatValue}>
            <Text
              style={[styles.flowAmount, { color: amountColor }]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {amount}
            </Text>

            {secondary}
          </View>
        )}
      </View>

      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  flowStat: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },

  flowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  flowStatText: {
    flex: 1,
    minWidth: 0,
  },

  flowStatTextSplit: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },

  flowStatInfo: {
    flex: 1,
    minWidth: 0,
  },

  flowStatValue: {
    alignItems: "flex-end",
    flexShrink: 0,
  },

  flowLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },

  flowAmount: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    marginTop: 2,
  },
});
