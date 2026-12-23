import { X } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";
import { CalendarPicker } from "@/components/ui/calendar-picker";

type CalendarDialogProps = {
  visible: boolean;
  title: string;
  value: string;
  onClose: () => void;
  onSelect: (date: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  embedded?: boolean;
};

export function CalendarDialog({
  visible, title, value, onClose, onSelect, minimumDate, maximumDate, embedded = false,
}: CalendarDialogProps) {
  const { t } = useTranslation();
  if (!visible) return null;

  const content = (
    <View style={styles.overlay}>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t("transactions.filterModal.date.closeCalendar")}
      />
      <View style={styles.dialog} accessibilityViewIsModal role="dialog" aria-modal>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t("transactions.filterModal.date.closeCalendar")}
            style={styles.close}
          >
            <X size={20} color={colors.textSecondary} />
          </Pressable>
        </View>
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <CalendarPicker value={value} onSelect={onSelect} minimumDate={minimumDate} maximumDate={maximumDate} />
        </ScrollView>
      </View>
    </View>
  );

  if (embedded) return content;

  return <Modal visible transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>{content}</Modal>;
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 10,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
    backgroundColor: "rgba(42, 38, 32, 0.45)",
  },
  dialog: {
    width: "100%",
    maxWidth: 460,
    maxHeight: "90%",
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  content: { flexShrink: 1 },
  title: { color: colors.text, fontFamily: fonts.body.bold, fontSize: typography.size.lg },
  close: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
});
