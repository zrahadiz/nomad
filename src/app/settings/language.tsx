import { useState } from "react";

import { changeAppLanguage, type AppLanguage } from "@/i18n";
import { Check } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { feedback } from "@/lib/helper/feedback";

const languages: {
  code: AppLanguage;
  flag: string;
  name: string;
  subtitle: string;
}[] = [
  {
    code: "en",
    flag: "🇬🇧",
    name: "English",
    subtitle: "English",
  },
  {
    code: "id",
    flag: "🇮🇩",
    name: "Bahasa Indonesia",
    subtitle: "Indonesian",
  },
];

export default function LanguageScreen() {
  const { t, i18n } = useTranslation();

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

  const [changing, setChanging] = useState(false);

  const currentLanguage = (i18n.resolvedLanguage ?? i18n.language).split(
    "-",
  )[0];

  async function handleLanguageChange(language: AppLanguage) {
    if (changing || language === currentLanguage) return;

    try {
      setChanging(true);
      await changeAppLanguage(language);
    } catch (error) {
      // Keep the current language and inform the user if saving fails.
      console.error("Failed to change language:", error);

      feedback.alert(
        t("settings.language.changeFailed", {
          defaultValue: "Couldn't change the language",
        }),
        error instanceof Error ? error.message : t("common.tryAgain"),
        undefined,
        { tone: "error" },
      );
    } finally {
      setChanging(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.description}>
        {t("settings.language.description")}
      </Text>

      <View style={styles.languageCard}>
        {languages.map((language, index) => {
          const selected = currentLanguage === language.code;

          return (
            <View key={language.code}>
              {index > 0 && <View style={styles.divider} />}

              <Pressable
                onPress={() => void handleLanguageChange(language.code)}
                disabled={changing}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: changing }}
                accessibilityLabel={`${language.name}, ${language.subtitle}`}
                style={({ pressed }) => [
                  styles.languageOption,
                  selected && { backgroundColor: accent.accentLight },
                  pressed && !selected && styles.languageOptionPressed,
                ]}
              >
                <View style={styles.flagTile}>
                  <Text style={styles.flag}>{language.flag}</Text>
                </View>

                <View style={styles.languageInfo}>
                  <Text style={styles.languageName}>{language.name}</Text>
                  <Text style={styles.languageSubtitle}>
                    {language.subtitle}
                  </Text>
                </View>

                <View
                  style={[
                    styles.radioOuter,
                    selected && {
                      backgroundColor: accent.accent,
                      borderColor: accent.accent,
                    },
                  ]}
                >
                  {selected && (
                    <Check size={14} color={accent.onAccent} strokeWidth={3} />
                  )}
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  description: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 21,
    marginBottom: spacing.lg,
  },
  languageCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  languageOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  languageOptionPressed: {
    backgroundColor: colors.background,
  },
  flagTile: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  flag: {
    fontSize: 24,
  },
  languageInfo: {
    flex: 1,
    gap: spacing.xs,
  },
  languageName: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
  languageSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
