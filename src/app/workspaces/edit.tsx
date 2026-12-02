import { useEffect, useRef, useState, type ComponentRef } from "react";

import { useLocalSearchParams, useRouter } from "expo-router";
import { AlertTriangle, Check, Search } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { SafeScreen } from "@/components/layout/safe-screen";

import {
  countries,
  getCountryByCode,
  type Country,
} from "@/constants/countries";
import {
  colors,
  fonts,
  getWorkspaceAccent,
  radius,
  spacing,
  typography,
} from "@/constants/theme";

import { feedback } from "@/lib/helper/feedback";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

type FieldAnchor = "name" | "country";

export default function EditWorkspaceScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();

  const [name, setName] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [countrySearch, setCountrySearch] = useState("");
  // Inline validation: one message per field, shown under that field.
  const [errors, setErrors] = useState<Partial<Record<FieldAnchor, string>>>(
    {},
  );
  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);
  const fieldY = useRef<Partial<Record<FieldAnchor, number>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const editWorkspace = useWorkspaceStore((state) => state.editWorkspace);

  const workspace = workspaces.find((item) => item.id === id);

  // Brand: accent of the workspace being edited. It previews the accent of
  // the selected country live, since some countries have a pinned accent.
  const accent = getWorkspaceAccent(
    workspace?.id,
    selectedCountry?.code ?? workspace?.country_code,
  );

  const clearError = (field: FieldAnchor) => {
    setErrors((current) => {
      if (!current[field]) return current;

      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const trackAnchor = (anchor: FieldAnchor) => (event: LayoutChangeEvent) => {
    fieldY.current[anchor] = event.nativeEvent.layout.y;
  };

  const scrollToAnchor = (anchor: FieldAnchor) => {
    const y = fieldY.current[anchor];
    if (y === undefined) return;

    scrollRef.current?.scrollTo({
      y: Math.max(0, y - spacing.lg),
      animated: true,
    });
  };

  const filteredCountries = countries.filter((country) => {
    const query = countrySearch.trim().toLowerCase();

    return (
      country.name.toLowerCase().includes(query) ||
      country.code.toLowerCase().includes(query) ||
      country.currencyCode.toLowerCase().includes(query) ||
      country.currencyName.toLowerCase().includes(query)
    );
  });

  useEffect(() => {
    if (!workspace) return;

    setName(workspace.name);
    setSelectedCountry(getCountryByCode(workspace.country_code) ?? null);
  }, [workspace]);

  const handleUpdateWorkspace = async () => {
    if (isSubmitting || !workspace) return;

    const trimmedName = name.trim();

    const nextErrors: Partial<Record<FieldAnchor, string>> = {};

    if (!trimmedName) {
      nextErrors.name = t("workspace.edit.validation.nameRequired");
    } else if (trimmedName.length > 40) {
      nextErrors.name = t("workspace.edit.validation.nameTooLong");
    }

    if (!selectedCountry) {
      nextErrors.country = t("workspace.edit.validation.countryRequired");
    }

    setErrors(nextErrors);

    if (nextErrors.name || nextErrors.country) {
      scrollToAnchor(nextErrors.name ? "name" : "country");
      return;
    }

    // Already validated above; this check only narrows the types.
    if (!selectedCountry) return;

    setIsSubmitting(true);

    try {
      await editWorkspace(workspace.id, {
        name: trimmedName,
        country_code: selectedCountry.code,
        currency_code: selectedCountry.currencyCode,
      });

      router.back();
    } catch (err) {
      const message = err instanceof Error ? err.message : undefined;

      const errorCode = (err as { code?: string }).code;

      if (
        errorCode === "23505" ||
        message?.includes("workspaces_user_name_unique")
      ) {
        setErrors({ name: t("workspace.edit.validation.duplicateName") });
        scrollToAnchor("name");
      } else {
        feedback.alert(
          t("workspace.edit.errors.updateFailed"),
          message,
          undefined,
          { tone: "error" },
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!workspace) {
    return (
      <SafeScreen backgroundColor={colors.background} edges={["bottom"]}>
        <View style={styles.notFoundContainer}>
          <View style={styles.notFoundIcon}>
            <Text style={styles.illustrationEmoji}>🌏</Text>
          </View>

          <Text style={styles.notFoundTitle}>
            {t("workspace.edit.notFound.title")}
          </Text>

          <Text style={styles.notFoundDescription}>
            {t("workspace.edit.notFound.description")}
          </Text>

          <Pressable
            style={({ pressed }) => [
              styles.createButton,
              styles.notFoundButton,
              pressed && styles.createButtonPressed,
            ]}
            onPress={() => router.back()}
            accessibilityRole="button"
          >
            <Text style={styles.createButtonText}>{t("common.goBack")}</Text>
          </Pressable>
        </View>
      </SafeScreen>
    );
  }

  return (
    <SafeScreen backgroundColor={colors.background} edges={["bottom"]}>
      <WorkspaceGate>
        <View style={styles.screen}>
          <KeyboardAwareScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.intro}>
              <View
                style={[
                  styles.illustration,
                  { backgroundColor: accent.accentLight },
                ]}
              >
                <Text style={styles.illustrationEmoji}>🌏</Text>
              </View>

              <View style={styles.introText}>
                <Text style={styles.title}>
                  {t("workspace.edit.intro.title")}
                </Text>
                <Text style={styles.description}>
                  {t("workspace.edit.intro.description")}
                </Text>
              </View>
            </View>

            <View style={styles.fieldGroup} onLayout={trackAnchor("name")}>
              <Text style={styles.label}>{t("workspace.edit.name.label")}</Text>

              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  clearError("name");
                }}
                placeholder={t("workspace.edit.name.placeholder")}
                placeholderTextColor={colors.textSecondary}
                style={[styles.input, errors.name && styles.inputError]}
                maxLength={40}
                autoCapitalize="words"
                returnKeyType="done"
                accessibilityLabel={t("workspace.edit.name.accessibilityLabel")}
              />

              <FieldError message={errors.name} />

              <Text style={styles.helperText}>
                {t("workspace.edit.name.helper")}
              </Text>
            </View>

            <View style={styles.fieldGroup} onLayout={trackAnchor("country")}>
              <Text style={styles.label}>
                {t("workspace.edit.country.label")}
              </Text>

              <View style={styles.searchContainer}>
                <Search size={20} color={colors.textSecondary} />
                <TextInput
                  value={countrySearch}
                  onChangeText={setCountrySearch}
                  placeholder={t("workspace.edit.country.searchPlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  style={styles.searchInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel={t(
                    "workspace.edit.country.searchPlaceholder",
                  )}
                />
              </View>

              <ScrollView
                style={[
                  styles.countryList,
                  errors.country && styles.inputError,
                ]}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator
              >
                {filteredCountries.length > 0 ? (
                  filteredCountries.map((country) => {
                    const isSelected = selectedCountry?.code === country.code;

                    return (
                      <Pressable
                        key={country.code}
                        style={[
                          styles.countryOption,
                          isSelected && {
                            backgroundColor: accent.accentLight,
                          },
                        ]}
                        onPress={() => {
                          setSelectedCountry(country);
                          clearError("country");
                        }}
                        accessibilityRole="button"
                        accessibilityState={{ selected: isSelected }}
                      >
                        <Text style={styles.countryFlag}>{country.flag}</Text>

                        <View style={styles.countryDetails}>
                          <Text style={styles.countryName}>{country.name}</Text>
                          <Text style={styles.countryCurrency}>
                            {country.currencyCode} · {country.currencyName}
                          </Text>
                        </View>

                        {isSelected && (
                          <Check size={20} color={accent.accent} />
                        )}
                      </Pressable>
                    );
                  })
                ) : (
                  <View style={styles.noResults}>
                    <Text style={styles.noResultsText}>
                      {t("workspace.edit.country.noResults")}
                    </Text>
                  </View>
                )}
              </ScrollView>

              <FieldError message={errors.country} />

              <Text style={styles.helperText}>
                {t("workspace.edit.country.helper")}
              </Text>

              {selectedCountry && (
                <View style={styles.currencyCard}>
                  <View style={styles.currencyIcon}>
                    <Text style={styles.currencyFlag}>
                      {selectedCountry.flag}
                    </Text>
                  </View>

                  <View style={styles.currencyDetails}>
                    <Text style={styles.currencyLabel}>
                      {t("workspace.edit.currency.label")}
                    </Text>
                    <Text style={styles.currencyValue}>
                      {selectedCountry.currencyCode}
                    </Text>
                    <Text style={styles.currencyName} numberOfLines={1}>
                      {selectedCountry.currencyName}
                    </Text>
                  </View>

                  <View style={styles.automaticBadge}>
                    <Text style={styles.automaticBadgeText}>
                      {t("workspace.edit.currency.automatic")}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            <View
              style={[styles.infoCard, { backgroundColor: accent.accentLight }]}
            >
              <Text style={[styles.infoTitle, { color: accent.accentDark }]}>
                {t("workspace.edit.reassurance.title")}
              </Text>
              <Text
                style={[styles.infoDescription, { color: accent.accentDark }]}
              >
                {t("workspace.edit.reassurance.description")}
              </Text>
            </View>
          </KeyboardAwareScrollView>

          <View style={styles.footer}>
            <View style={styles.footerButtons}>
              <Pressable
                style={({ pressed }) => [
                  styles.createButton,
                  {
                    backgroundColor: pressed
                      ? accent.accentDark
                      : accent.accent,
                  },
                  isSubmitting && styles.disabledButton,
                ]}
                onPress={handleUpdateWorkspace}
                disabled={isSubmitting}
                accessibilityRole="button"
                accessibilityState={{
                  disabled: isSubmitting,
                  busy: isSubmitting,
                }}
              >
                {isSubmitting && (
                  <ActivityIndicator
                    size="small"
                    color={colors.textOnPrimary}
                  />
                )}

                <Text style={styles.createButtonText}>
                  {isSubmitting
                    ? t("workspace.edit.actions.saving")
                    : t("workspace.edit.actions.save")}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </WorkspaceGate>
    </SafeScreen>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <View
      style={styles.fieldError}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <AlertTriangle size={14} color={colors.danger} />
      <Text style={styles.fieldErrorText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  flex: {
    flex: 1,
  },

  content: {
    padding: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },

  /* Intro */
  intro: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  illustration: {
    width: 64,
    height: 64,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },

  illustrationEmoji: {
    fontSize: 32,
  },

  introText: {
    flex: 1,
    gap: spacing.xs,
  },

  title: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontFamily: fonts.body.bold,
  },

  description: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 20,
  },

  /* Fields */
  fieldGroup: {
    gap: spacing.sm,
  },

  label: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: typography.size.md,
  },

  helperText: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    lineHeight: 18,
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },

  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: typography.size.md,
    paddingVertical: spacing.sm,
  },

  /* Country list */
  countryList: {
    maxHeight: 264,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },

  noResults: {
    padding: spacing.xl,
    alignItems: "center",
  },

  noResultsText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },

  countryOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  countryOptionSelected: {
    backgroundColor: colors.primaryLight,
  },

  countryFlag: {
    fontSize: 26,
  },

  countryDetails: {
    flex: 1,
    gap: 2,
  },

  countryName: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.medium,
  },

  countryCurrency: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  /* Default currency */
  currencyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.successLight,
    borderRadius: radius.lg,
    padding: spacing.md,
  },

  currencyIcon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },

  currencyFlag: {
    fontSize: 24,
  },

  currencyDetails: {
    flex: 1,
    gap: 2,
  },

  currencyLabel: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.medium,
  },

  currencyValue: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.bold,
  },

  currencyName: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  automaticBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },

  automaticBadgeText: {
    color: colors.success,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  /* Info */
  infoCard: {
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },

  infoTitle: {
    color: colors.primaryDark,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  infoDescription: {
    color: colors.primaryDark,
    fontSize: typography.size.sm,
    lineHeight: 22,
  },

  /* Footer */
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  inputError: {
    borderColor: colors.danger,
  },

  fieldError: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
  },

  fieldErrorText: {
    flex: 1,
    color: colors.danger,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
    lineHeight: 18,
  },

  footerButtons: {
    flexDirection: "row",
    gap: spacing.md,
  },

  cancelButton: {
    flex: 1,
    minHeight: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  cancelButtonPressed: {
    backgroundColor: colors.background,
  },

  cancelButtonText: {
    color: colors.textSecondary,
    fontSize: typography.size.md,
    fontFamily: fonts.body.medium,
  },

  createButton: {
    flex: 2,
    minHeight: 54,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
  },

  createButtonPressed: {
    backgroundColor: colors.primaryDark,
  },

  disabledButton: {
    opacity: 0.6,
  },

  /* Not found */
  notFoundContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },

  notFoundIcon: {
    width: 76,
    height: 76,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },

  notFoundTitle: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontFamily: fonts.body.bold,
  },

  notFoundDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    textAlign: "center",
    lineHeight: 20,
  },

  notFoundButton: {
    alignSelf: "stretch",
    flex: 0,
    marginTop: spacing.lg,
  },

  createButtonText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
});
