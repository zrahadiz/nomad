import { Pressable, StyleSheet, Text, View } from "react-native";

import {
  colors,
  fonts,
  radius,
  spacing,
  typography,
  type WorkspaceAccent,
} from "@/constants/theme";

type AccountTypeControlProps<T extends string> = {
  options: { label: string; value: T }[];
  value: T;
  onChange: (value: T) => void;
  accent: WorkspaceAccent;
};

export function AccountTypeControl<T extends string>({
  options,
  value,
  onChange,
  accent,
}: AccountTypeControlProps<T>) {
  return (
    <View style={styles.segmented}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[
              styles.segment,
              selected && { backgroundColor: accent.accentLight },
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                selected && [
                  styles.segmentTextSelected,
                  { color: accent.accentDark },
                ],
              ]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  segmented: {
    flexDirection: "row",
    gap: spacing.xs,
    padding: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
  },
  segment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.md,
  },
  segmentText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
  },
  segmentTextSelected: {
    color: colors.primary,
    fontFamily: fonts.body.semibold,
  },
});
