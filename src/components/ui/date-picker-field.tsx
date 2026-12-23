import { useState } from "react";

import { CalendarDays } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, spacing } from "@/constants/theme";
import { formatShortDate } from "@/lib/helper/date";
import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";
import { CalendarDialog } from "@/components/ui/calendar-dialog";

type DatePickerFieldProps = {
  label: string;
  value: string;
  onChange: (date: string) => void;
  maximumDate?: Date;
  minimumDate?: Date;
};

export function DatePickerField({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
}: DatePickerFieldProps) {
  const accent = useWorkspaceAccent();
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const locale = i18n.language.startsWith("id") ? "id-ID" : "en-GB";
  const displayDate = formatShortDate(value, locale, true);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        onPress={() => setIsOpen((open) => !open)}
        style={[styles.field, isOpen && { borderColor: accent.accent }]}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${displayDate}`}
        accessibilityState={{ expanded: isOpen }}
        aria-expanded={isOpen}
      >
        <Text style={styles.value}>{displayDate}</Text>

        <CalendarDays
          size={20}
          color={colors.textSecondary}
          strokeWidth={1.8}
        />
      </Pressable>

      <CalendarDialog
        visible={isOpen}
        onClose={() => setIsOpen(false)}
        title={label}
        value={value}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onSelect={(date) => {
          onChange(date);
          setIsOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.text,
  },
  field: {
    minHeight: 54,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  value: {
    fontSize: 16,
    color: colors.text,
  },
});
