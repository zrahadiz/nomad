import { useEffect, useRef, useState, type ComponentRef } from "react";

import { AlertTriangle, Archive, ChevronRight } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import { SafeScreen } from "@/components/layout/safe-screen";
import { AppIcon } from "@/components/ui/app-icon";
import { BottomSheetModal } from "@/components/ui/bottom-modal";

import {
  colors,
  fonts,
  radius,
  shadow,
  spacing,
  typography,
} from "@/constants/theme";

import {
  categoryIconOptions,
  getCategoryIconName,
  getIconComponent,
  type CategoryIconName,
} from "@/constants/icons";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { feedback } from "@/lib/helper/feedback";

import {
  archiveCategory,
  createCategory,
  updateCategory,
} from "@/services/category-service";

import { useCategoryStore } from "@/stores/use-category-store";

import type { categoryType, financialCategory } from "@/types/finances";

const NAME_MAX_LENGTH = 40;

const colorOptions = [
  "#245C45",
  "#4F86C6",
  "#8B6BC1",
  "#D17B45",
  "#D69B35",
  "#C65B50",
  "#429A91",
  "#718096",
  "#B45C8A",
  "#6B8E45",
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function tint(color: string, alpha = 0.14): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return colors.sand;

  const hex = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");

  return `${color}${hex}`;
}

/* -------------------------------------------------------------------------- */
/* Screen                                                                      */
/* -------------------------------------------------------------------------- */

export default function CategoriesScreen() {
  const { t } = useTranslation();
  const iconOptions = categoryIconOptions;

  const accent = useWorkspaceAccent();

  const categories = useCategoryStore((state) => state.categories);
  const loading = useCategoryStore((state) => state.categoriesLoading);
  const error = useCategoryStore((state) => state.categoriesError);
  const fetchCategories = useCategoryStore((state) => state.fetchCategories);

  const [activeType, setActiveType] = useState<categoryType>("expense");

  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<financialCategory | null>(null);

  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<CategoryIconName>("tag");
  const [selectedColor, setSelectedColor] = useState(colorOptions[0]);

  const [saving, setSaving] = useState(false);

  const [nameError, setNameError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();

  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);

  const scrollRef = useRef<ComponentRef<typeof KeyboardAwareScrollView>>(null);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  /* ------------------------------------------------------------------------ */
  /* Category data                                                             */
  /* ------------------------------------------------------------------------ */

  const countFor = (type: categoryType) =>
    categories.filter(
      (category) => category.type === type && !category.isArchived,
    ).length;

  const activeCategories = categories.filter(
    (category) => category.type === activeType && !category.isArchived,
  );

  const defaultCategories = activeCategories.filter(
    (category) => category.isDefault,
  );

  const customCategories = activeCategories.filter(
    (category) => !category.isDefault,
  );

  /* ------------------------------------------------------------------------ */
  /* Modal actions                                                             */
  /* ------------------------------------------------------------------------ */

  function resetErrors() {
    setNameError(undefined);
    setFormError(undefined);
  }

  function openCreateModal() {
    setEditingCategory(null);
    setName("");
    setSelectedIcon("tag");
    setSelectedColor(colorOptions[0]);
    resetErrors();
    setModalVisible(true);
  }

  function openEditModal(category: financialCategory) {
    setEditingCategory(category);
    setName(category.name);
    setSelectedIcon(getCategoryIconName(category.icon));
    setSelectedColor(category.color ?? colorOptions[0]);
    resetErrors();
    setModalVisible(true);
  }

  function closeModal() {
    if (saving) return;

    setModalVisible(false);
    setEditingCategory(null);
  }

  /* ------------------------------------------------------------------------ */
  /* Save category                                                             */
  /* ------------------------------------------------------------------------ */

  async function handleSave() {
    if (saving) return;

    const trimmedName = name.trim();

    if (!trimmedName) {
      setNameError(
        t("settings.categories.validation.nameRequired", {
          defaultValue: "Please enter a category name.",
        }),
      );
      nameRef.current?.focus();
      return;
    }

    const isDuplicate = categories.some(
      (category) =>
        category.type === activeType &&
        !category.isArchived &&
        category.id !== editingCategory?.id &&
        category.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    );

    if (isDuplicate) {
      setNameError(
        t("settings.categories.validation.duplicate", {
          defaultValue: "You already have a category with this name.",
        }),
      );
      nameRef.current?.focus();
      return;
    }

    try {
      setSaving(true);
      setFormError(undefined);

      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: trimmedName,
          icon: selectedIcon,
          color: selectedColor,
        });
      } else {
        await createCategory({
          name: trimmedName,
          type: activeType,
          icon: selectedIcon,
          color: selectedColor,
        });
      }

      setModalVisible(false);
      setEditingCategory(null);

      feedback.toast(
        t("settings.categories.saved", { defaultValue: "Category saved" }),
        { tone: "success" },
      );

      await fetchCategories();
    } catch (saveError) {
      setFormError(
        saveError instanceof Error ? saveError.message : t("common.tryAgain"),
      );
    } finally {
      setSaving(false);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Archive category                                                          */
  /* ------------------------------------------------------------------------ */

  async function handleArchive(category: financialCategory) {
    try {
      await archiveCategory(category.id);
      await fetchCategories();

      feedback.toast(
        t("settings.categories.archived", {
          defaultValue: "Category archived",
        }),
        { tone: "success" },
      );
    } catch (archiveError) {
      feedback.alert(
        t("settings.categories.error.title", {
          defaultValue: "Something went wrong",
        }),
        archiveError instanceof Error
          ? archiveError.message
          : t("common.tryAgain"),
        undefined,
        { tone: "error" },
      );
    }
  }

  function confirmArchive(category: financialCategory) {
    feedback.alert(
      t("settings.categories.archive.title", {
        defaultValue: "Archive category?",
      }),
      t("settings.categories.archive.message", {
        name: category.name,
        defaultValue: `Are you sure you want to archive "${category.name}"? It will no longer be available for new transactions.`,
      }),
      [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("settings.categories.archive.confirm", {
            defaultValue: "Archive",
          }),
          style: "destructive",
          onPress: () => {
            void handleArchive(category);
          },
        },
      ],
      { tone: "destructive" },
    );
  }

  function handleArchivePress() {
    if (!editingCategory || saving) return;

    const category = editingCategory;

    setModalVisible(false);
    setEditingCategory(null);
    confirmArchive(category);
  }

  /* ------------------------------------------------------------------------ */
  /* Category list                                                             */
  /* ------------------------------------------------------------------------ */

  function renderCategory(category: financialCategory) {
    const CategoryIcon = getIconComponent(category.icon);
    const baseColor = category.color ?? accent.accent;

    const content = (
      <>
        <View
          style={[styles.categoryIcon, { backgroundColor: tint(baseColor) }]}
        >
          <CategoryIcon size={20} color={baseColor} />
        </View>

        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName} numberOfLines={1}>
            {category.name}
          </Text>

          <Text style={styles.categoryDescription}>
            {category.isDefault
              ? t("settings.categories.defaultCategory", {
                  defaultValue: "Default category",
                })
              : t("settings.categories.customCategory", {
                  defaultValue: "Custom category",
                })}
          </Text>
        </View>

        {category.isDefault ? (
          <View style={styles.defaultBadge}>
            <Text style={styles.defaultBadgeText}>
              {t("settings.categories.default", { defaultValue: "Default" })}
            </Text>
          </View>
        ) : (
          <ChevronRight size={20} color={colors.textSecondary} />
        )}
      </>
    );

    if (category.isDefault) {
      return <View style={styles.categoryRow}>{content}</View>;
    }

    return (
      <Pressable
        onPress={() => openEditModal(category)}
        accessibilityRole="button"
        accessibilityLabel={category.name}
        accessibilityHint={t("settings.categories.edit", {
          defaultValue: "Edit",
        })}
        style={({ pressed }) => [
          styles.categoryRow,
          pressed && styles.categoryRowPressed,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  function renderList(list: financialCategory[]) {
    return list.map((category, index) => (
      <View key={category.id}>
        {index > 0 && <View style={styles.divider} />}
        {renderCategory(category)}
      </View>
    ));
  }

  /* ------------------------------------------------------------------------ */
  /* Modal data                                                                */
  /* ------------------------------------------------------------------------ */

  const previewName = name.trim();
  const PreviewIcon = getIconComponent(selectedIcon);

  const typeOptions: { key: categoryType; label: string }[] = [
    {
      key: "expense",
      label: t("settings.categories.expense", { defaultValue: "Expense" }),
    },
    {
      key: "income",
      label: t("settings.categories.income", { defaultValue: "Income" }),
    },
  ];

  /* ------------------------------------------------------------------------ */
  /* Render                                                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <SafeScreen backgroundColor={colors.background} edges={["bottom"]}>
      <WorkspaceGate>
        <View style={styles.screen}>
          <KeyboardAwareScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Intro */}
            <View style={styles.intro}>
              <Text style={styles.subtitle}>
                {t("settings.categories.subtitle", {
                  defaultValue:
                    "Organize your income and expenses with categories that work for you.",
                })}
              </Text>
            </View>

            {/* Category type selector */}
            <View style={styles.segmentedControl}>
              {typeOptions.map((option) => {
                const active = activeType === option.key;

                return (
                  <Pressable
                    key={option.key}
                    onPress={() => setActiveType(option.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    style={[styles.segment, active && styles.segmentActive]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        active && { color: accent.accentDark },
                      ]}
                    >
                      {option.label}
                    </Text>

                    <View
                      style={[
                        styles.segmentCount,
                        active && { backgroundColor: accent.accentLight },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentCountText,
                          active && { color: accent.accentDark },
                        ]}
                      >
                        {countFor(option.key)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {loading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="large" color={accent.accent} />
                <Text style={styles.stateText}>
                  {t("common.loading", { defaultValue: "Loading..." })}
                </Text>
              </View>
            ) : error ? (
              <View style={styles.centerState}>
                <Text style={styles.errorText}>{error}</Text>

                <Pressable onPress={() => void fetchCategories}>
                  <Text style={[styles.retryText, { color: accent.accent }]}>
                    {t("common.retry", { defaultValue: "Try again" })}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <>
                {/* Custom categories */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                      {t("settings.categories.myCategories", {
                        defaultValue: "My categories",
                      })}
                    </Text>

                    <Text style={styles.sectionCount}>
                      {customCategories.length}
                    </Text>
                  </View>

                  <View style={styles.categoryCard}>
                    {customCategories.length > 0 ? (
                      renderList(customCategories)
                    ) : (
                      <View style={styles.emptyCustom}>
                        <View
                          style={[
                            styles.emptyIcon,
                            { backgroundColor: accent.accentLight },
                          ]}
                        >
                          <AppIcon
                            name="tag"
                            size={23}
                            color={accent.accent}
                            background={false}
                          />
                        </View>

                        <Text style={styles.emptyTitle}>
                          {t("settings.categories.empty.title", {
                            defaultValue: "No custom categories yet",
                          })}
                        </Text>

                        <Text style={styles.emptyDescription}>
                          {t("settings.categories.empty.description", {
                            defaultValue:
                              "Create your own category to organize your finances your way.",
                          })}
                        </Text>

                        <Pressable
                          onPress={openCreateModal}
                          accessibilityRole="button"
                          style={({ pressed }) => [
                            styles.emptyButton,
                            { backgroundColor: accent.accentLight },
                            pressed && styles.buttonPressed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.emptyButtonText,
                              { color: accent.accentDark },
                            ]}
                          >
                            {t("settings.categories.add", {
                              defaultValue: "Add Category",
                            })}
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>

                {/* Default categories */}
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <Text style={styles.sectionTitle}>
                      {t("settings.categories.defaultCategories", {
                        defaultValue: "Default categories",
                      })}
                    </Text>

                    <Text style={styles.sectionCount}>
                      {defaultCategories.length}
                    </Text>
                  </View>

                  <View style={styles.categoryCard}>
                    {defaultCategories.length > 0 ? (
                      renderList(defaultCategories)
                    ) : (
                      <Text style={styles.emptySectionText}>
                        {t("settings.categories.noDefaultCategories", {
                          defaultValue: "No default categories.",
                        })}
                      </Text>
                    )}
                  </View>
                </View>

                {/* Footer note */}
                <Text style={styles.footerNote}>
                  {t("settings.categories.footerNote", {
                    defaultValue:
                      "Default categories cannot be edited. Archived categories are hidden from new transactions, but existing records are preserved.",
                  })}
                </Text>
              </>
            )}
          </KeyboardAwareScrollView>

          {/* Bottom action */}
          <View style={styles.bottomAction}>
            <Pressable
              onPress={openCreateModal}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.addButton,
                {
                  backgroundColor: pressed ? accent.accentDark : accent.accent,
                },
              ]}
            >
              <AppIcon name="plus" size={20} color={accent.onAccent} />

              <Text style={[styles.addButtonText, { color: accent.onAccent }]}>
                {t("settings.categories.add", { defaultValue: "Add Category" })}
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Create / Edit category modal */}
        <BottomSheetModal
          visible={modalVisible}
          onClose={closeModal}
          title={
            editingCategory
              ? t("settings.categories.editTitle", {
                  defaultValue: "Edit category",
                })
              : t("settings.categories.createTitle", {
                  defaultValue: "New category",
                })
          }
          subtitle={
            activeType === "expense"
              ? t("settings.categories.expense", { defaultValue: "Expense" })
              : t("settings.categories.income", { defaultValue: "Income" })
          }
          maxHeight="90%"
          contentStyle={styles.modalForm}
          footer={
            <View style={styles.modalActions}>
              <Pressable
                onPress={closeModal}
                disabled={saving}
                accessibilityRole="button"
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>
                  {t("common.cancel")}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleSave()}
                disabled={saving}
                accessibilityRole="button"
                accessibilityState={{ disabled: saving, busy: saving }}
                style={({ pressed }) => [
                  styles.saveButton,
                  {
                    backgroundColor: pressed
                      ? accent.accentDark
                      : accent.accent,
                  },
                  saving && styles.buttonDisabled,
                ]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={accent.onAccent} />
                ) : (
                  <Text
                    style={[styles.saveButtonText, { color: accent.onAccent }]}
                  >
                    {editingCategory
                      ? t("common.save", { defaultValue: "Save changes" })
                      : t("settings.categories.create", {
                          defaultValue: "Create",
                        })}
                  </Text>
                )}
              </Pressable>
            </View>
          }
        >
          {/* Category name */}
          <View style={styles.labelRow}>
            <Text style={styles.inputLabel}>
              {t("settings.categories.name", { defaultValue: "Category name" })}
            </Text>

            <Text style={styles.counter}>
              {name.length}/{NAME_MAX_LENGTH}
            </Text>
          </View>

          <TextInput
            ref={nameRef}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setNameError(undefined);
              setFormError(undefined);
            }}
            placeholder={t("settings.categories.namePlaceholder", {
              defaultValue: "e.g. Transportation",
            })}
            placeholderTextColor={colors.textSecondary}
            maxLength={NAME_MAX_LENGTH}
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={() => void handleSave()}
            style={[styles.nameInput, nameError && styles.inputError]}
          />

          <FieldError message={nameError} />

          {/* Icon picker */}
          <View style={styles.pickerSection}>
            <Text style={styles.inputLabel}>
              {t("settings.categories.chooseIcon", {
                defaultValue: "Choose an icon",
              })}
            </Text>

            <View style={styles.iconGrid}>
              {iconOptions.map((iconName) => {
                const Icon = getIconComponent(iconName);
                const selected = selectedIcon === iconName;

                return (
                  <Pressable
                    key={iconName}
                    onPress={() => setSelectedIcon(iconName)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[
                      styles.iconOption,
                      selected && {
                        backgroundColor: tint(selectedColor, 0.16),
                        borderColor: selectedColor,
                      },
                    ]}
                  >
                    <Icon
                      size={21}
                      color={selected ? selectedColor : colors.textSecondary}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Color picker */}
          <View style={styles.pickerSection}>
            <Text style={styles.inputLabel}>
              {t("settings.categories.chooseColor", {
                defaultValue: "Choose a color",
              })}
            </Text>

            <View style={styles.colorGrid}>
              {colorOptions.map((color) => {
                const selected = selectedColor === color;

                return (
                  <Pressable
                    key={color}
                    onPress={() => setSelectedColor(color)}
                    style={[
                      styles.colorRing,
                      selected && { borderColor: color },
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={`Select color ${color}`}
                  >
                    <View
                      style={[styles.colorOption, { backgroundColor: color }]}
                    >
                      {selected && (
                        <AppIcon
                          name="check"
                          size={17}
                          color={colors.surface}
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Live preview */}
          <View style={styles.pickerSection}>
            <Text style={styles.inputLabel}>
              {t("settings.categories.preview", {
                defaultValue: "Live preview",
              })}
            </Text>
            <View style={styles.previewCard}>
              <View
                style={[
                  styles.previewIcon,
                  { backgroundColor: tint(selectedColor, 0.16) },
                ]}
              >
                <PreviewIcon size={26} color={selectedColor} />
              </View>

              <View style={styles.categoryInfo}>
                <Text
                  style={[
                    styles.previewName,
                    !previewName && styles.previewNamePlaceholder,
                  ]}
                  numberOfLines={1}
                >
                  {previewName ||
                    t("settings.categories.namePlaceholder", {
                      defaultValue: "e.g. Transportation",
                    })}
                </Text>

                <Text style={styles.categoryDescription}>
                  {activeType === "expense"
                    ? t("settings.categories.expense", {
                        defaultValue: "Expense",
                      })
                    : t("settings.categories.income", {
                        defaultValue: "Income",
                      })}
                </Text>
              </View>
            </View>
          </View>

          {/* Server error */}
          {formError ? (
            <View style={styles.formError} accessibilityRole="alert">
              <AlertTriangle size={16} color={colors.danger} />
              <Text style={styles.formErrorText}>{formError}</Text>
            </View>
          ) : null}

          {/* Archive */}
          {editingCategory ? (
            <Pressable
              onPress={handleArchivePress}
              disabled={saving}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.archiveButton,
                pressed && styles.buttonPressed,
              ]}
            >
              <Archive size={18} color={colors.danger} />

              <Text style={styles.archiveButtonText}>
                {t("settings.categories.archive.action", {
                  defaultValue: "Archive",
                })}
              </Text>
            </Pressable>
          ) : null}
        </BottomSheetModal>
      </WorkspaceGate>
    </SafeScreen>
  );
}

/* -------------------------------------------------------------------------- */
/* Field error                                                                 */
/* -------------------------------------------------------------------------- */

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

/* -------------------------------------------------------------------------- */
/* Styles                                                                      */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },

  flex: {
    flex: 1,
  },

  /* Main content: aligned with Add Transaction */
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },

  intro: {
    paddingTop: spacing.md,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 21,
  },

  /* Type selector */
  segmentedControl: {
    flexDirection: "row",
    padding: 4,
    borderRadius: radius.lg,
    backgroundColor: colors.sand,
  },

  segment: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
  },

  segmentActive: {
    backgroundColor: colors.surface,
    ...shadow.card,
  },

  segmentText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  segmentCount: {
    minWidth: 22,
    alignItems: "center",
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 1,
    borderRadius: radius.full,
    backgroundColor: colors.sandDark,
  },

  segmentCountText: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  /* Sections */
  section: {
    gap: spacing.sm,
  },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xs,
  },

  sectionTitle: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.semibold,
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },

  sectionCount: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
  },

  /* Category cards */
  categoryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },

  divider: {
    height: 1,
    marginLeft: 70,
    backgroundColor: colors.border,
  },

  categoryRow: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },

  categoryRowPressed: {
    backgroundColor: colors.background,
  },

  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },

  categoryInfo: {
    flex: 1,
    gap: 3,
  },

  categoryName: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  categoryDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
  },

  defaultBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    backgroundColor: colors.sand,
  },

  defaultBadgeText: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  /* Empty states */
  emptySectionText: {
    padding: spacing.lg,
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },

  emptyCustom: {
    alignItems: "center",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },

  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
    textAlign: "center",
  },

  emptyDescription: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 21,
    textAlign: "center",
    marginTop: spacing.xs,
  },

  emptyButton: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.full,
  },

  emptyButtonText: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  footerNote: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    lineHeight: 19,
    paddingHorizontal: spacing.xs,
  },

  /* Loading / error */
  centerState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.xl,
  },

  stateText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },

  errorText: {
    color: colors.danger,
    textAlign: "center",
    fontSize: typography.size.sm,
  },

  retryText: {
    fontFamily: fonts.body.semibold,
    fontSize: typography.size.md,
  },

  /* Bottom action */
  bottomAction: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },

  addButton: {
    minHeight: 54,
    borderRadius: radius.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },

  addButtonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  buttonPressed: {
    opacity: 0.8,
  },

  buttonDisabled: {
    opacity: 0.6,
  },

  /* Modal */
  modalForm: {
    paddingBottom: spacing.md,
  },

  previewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.xl,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },

  previewIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },

  previewName: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontFamily: fonts.display.semibold,
  },

  previewNamePlaceholder: {
    color: colors.textSecondary,
    fontFamily: fonts.body.regular,
  },

  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },

  inputLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    marginBottom: spacing.sm,
  },

  counter: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    marginBottom: spacing.sm,
  },

  nameInput: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: typography.size.md,
  },

  inputError: {
    borderColor: colors.danger,
  },

  fieldError: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },

  fieldErrorText: {
    flex: 1,
    color: colors.danger,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.medium,
    lineHeight: 18,
  },

  pickerSection: {
    marginTop: spacing.xl,
  },

  iconGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  iconOption: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  colorGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },

  colorRing: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },

  colorOption: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  formError: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerLight,
  },

  formErrorText: {
    flex: 1,
    color: colors.danger,
    fontSize: typography.size.sm,
    lineHeight: 20,
  },

  archiveButton: {
    marginTop: spacing.xl,
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: colors.dangerLight,
  },

  archiveButtonText: {
    color: colors.danger,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  modalActions: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.lg,
  },

  cancelButton: {
    flex: 1,
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  cancelButtonText: {
    color: colors.text,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  saveButton: {
    flex: 1.5,
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: radius.md,
  },

  saveButtonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
});
