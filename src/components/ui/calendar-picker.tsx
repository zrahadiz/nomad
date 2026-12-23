import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";
import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";
import { isValidDate, parseLocalDate, toISODate } from "@/lib/helper/date";

type CalendarPickerProps = {
  value: string;
  onSelect: (date: string) => void;
  minimumDate?: Date;
  maximumDate?: Date;
};

export function CalendarPicker({ value, onSelect, minimumDate, maximumDate }: CalendarPickerProps) {
  const { t, i18n } = useTranslation();
  const accent = useWorkspaceAccent();
  const locale = i18n.language.startsWith("id") ? "id-ID" : "en-GB";
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = isValidDate(value) ? parseLocalDate(value) : new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1, 12);
  });
  const [view, setView] = useState<"days" | "months" | "years">("days");
  const [yearPage, setYearPage] = useState(() => {
    const date = isValidDate(value) ? parseLocalDate(value) : new Date();
    return Math.floor(date.getFullYear() / 12) * 12;
  });

  const year = visibleMonth.getFullYear();
  const month = visibleMonth.getMonth();
  const firstWeekday = (visibleMonth.getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();
  const today = toISODate(new Date());
  const minimum = minimumDate ? toISODate(minimumDate) : null;
  const maximum = maximumDate ? toISODate(maximumDate) : null;
  const weekdayLabels = Array.from({ length: 7 }, (_, index) =>
    new Date(2024, 0, index + 1, 12).toLocaleDateString(locale, { weekday: "short" }),
  );

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        <Pressable
          onPress={() => {
            if (view === "years") setYearPage((page) => page - 12);
            else setVisibleMonth(new Date(year, month - (view === "months" ? 12 : 1), 1, 12));
          }}
          style={styles.navigationButton}
          accessibilityRole="button"
          accessibilityLabel={t(view === "years" ? "transactions.filterModal.date.previousYears" : view === "months" ? "transactions.filterModal.date.previousYear" : "transactions.filterModal.date.previousMonth")}
        >
          <ChevronLeft size={20} color={accent.accentDark} />
        </Pressable>
        <View style={styles.heading}>
          {view === "years" ? (
            <Text style={styles.monthLabel}>{yearPage} – {yearPage + 11}</Text>
          ) : (
            <>
              <Pressable onPress={() => setView(view === "months" ? "days" : "months")} accessibilityRole="button" accessibilityLabel={t("transactions.filterModal.date.chooseMonth")}>
                <Text style={styles.monthLabel}>{visibleMonth.toLocaleDateString(locale, { month: "long" })} ▾</Text>
              </Pressable>
              <Pressable onPress={() => { setYearPage(Math.floor(year / 12) * 12); setView("years"); }} accessibilityRole="button" accessibilityLabel={t("transactions.filterModal.date.chooseYear")}>
                <Text style={styles.monthLabel}>{year} ▾</Text>
              </Pressable>
            </>
          )}
        </View>
        <Pressable
          onPress={() => {
            if (view === "years") setYearPage((page) => page + 12);
            else setVisibleMonth(new Date(year, month + (view === "months" ? 12 : 1), 1, 12));
          }}
          style={styles.navigationButton}
          accessibilityRole="button"
          accessibilityLabel={t(view === "years" ? "transactions.filterModal.date.nextYears" : view === "months" ? "transactions.filterModal.date.nextYear" : "transactions.filterModal.date.nextMonth")}
        >
          <ChevronRight size={20} color={accent.accentDark} />
        </Pressable>
      </View>

      {view === "days" ? <View style={styles.grid}>
        {weekdayLabels.map((label, index) => (
          <View key={index} style={styles.cell}>
            <Text style={styles.weekday}>{label}</Text>
          </View>
        ))}
        {Array.from({ length: firstWeekday }, (_, index) => (
          <View key={`empty-${index}`} style={styles.cell} />
        ))}
        {Array.from({ length: dayCount }, (_, index) => {
          const day = index + 1;
          const date = new Date(year, month, day, 12);
          const isoDate = toISODate(date);
          const selected = isoDate === value;
          const disabled = Boolean((minimum && isoDate < minimum) || (maximum && isoDate > maximum));
          return (
            <View key={isoDate} style={styles.cell}>
              <Pressable
                onPress={() => onSelect(isoDate)}
                disabled={disabled}
                accessibilityRole="radio"
                accessibilityLabel={date.toLocaleDateString(locale, {
                  weekday: "long", day: "numeric", month: "long", year: "numeric",
                })}
                accessibilityState={{ checked: selected, disabled }}
                aria-checked={selected}
                style={[
                  styles.day,
                  isoDate === today && { borderColor: accent.accent },
                  selected && { backgroundColor: accent.accent, borderColor: accent.accent },
                  disabled && styles.disabledDay,
                ]}
              >
                <Text style={[styles.dayText, selected && { color: accent.onAccent }]}>{day}</Text>
              </Pressable>
            </View>
          );
        })}
      </View> : (
        <View style={styles.grid}>
          {Array.from({ length: 12 }, (_, index) => {
            const isMonth = view === "months";
            const optionYear = yearPage + index;
            const selected = isMonth ? index === month : optionYear === year;
            const label = isMonth
              ? new Date(2024, index, 1, 12).toLocaleDateString(locale, { month: "short" })
              : String(optionYear);
            return (
              <View key={index} style={styles.choiceCell}>
                <Pressable
                  onPress={() => {
                    setVisibleMonth(new Date(isMonth ? year : optionYear, isMonth ? index : month, 1, 12));
                    setView("days");
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  style={[styles.choice, selected && { backgroundColor: accent.accentLight }]}
                >
                  <Text style={[styles.dayText, selected && { color: accent.accentDark }]}>{label}</Text>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  calendar: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, flex: 1 },
  navigationButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  monthLabel: { color: colors.text, fontSize: typography.size.md, fontFamily: fonts.body.bold },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  choiceCell: { width: "33.3333%", padding: spacing.xs },
  choice: { minHeight: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  cell: { width: "14.2857%", alignItems: "center", justifyContent: "center", minHeight: 40 },
  weekday: { color: colors.textSecondary, fontSize: typography.size.xs, fontFamily: fonts.body.semibold },
  day: { width: "100%", maxWidth: 38, height: 38, borderRadius: radius.full, borderWidth: 1, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  dayText: { color: colors.text, fontSize: typography.size.sm, fontFamily: fonts.body.medium },
  disabledDay: { opacity: 0.35 },
});
