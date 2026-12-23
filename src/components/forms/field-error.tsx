import { AlertTriangle } from "lucide-react-native";
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { colors, fonts, spacing, typography } from "@/constants/theme";

type FieldErrorProps = {
  message?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function FieldError({
  message,
  compact = false,
  style,
}: FieldErrorProps) {
  if (!message) return null;

  return (
    <View
      style={[styles.container, style]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <AlertTriangle size={14} color={colors.danger} />
      <Text style={[styles.message, compact && styles.compact]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  message: {
    flex: 1,
    color: colors.danger,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
    lineHeight: 18,
  },
  compact: {
    fontSize: typography.size.xs,
    lineHeight: 17,
  },
});
