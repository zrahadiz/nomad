import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { SafeScreen } from "@/components/layout/safe-screen";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import {
  archiveCategory,
  createCategory,
  updateCategory,
} from "@/services/category-service";

import { useCategoryStore } from "@/stores/use-category-store";

import { AppIcon } from "@/components/ui/app-icon";
import {
  categoryIconOptions,
  getCategoryIconName,
  getIconComponent,
  type CategoryIconName,
} from "@/constants/icons";
import type { categoryType, financialCategory } from "@/types/finances";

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

export default function CategoriesScreen() {
  const { t } = useTranslation();
  const iconOptions = categoryIconOptions;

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

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const activeCategories = categories.filter(
    (category) => category.type === activeType && !category.isArchived,
  );

  const defaultCategories = activeCategories.filter(
    (category) => category.isDefault,
  );

  const customCategories = activeCategories.filter(
    (category) => !category.isDefault,
  );

  function openCreateModal() {
    setEditingCategory(null);
    setName("");
    setSelectedIcon("tag");
    setSelectedColor(colorOptions[0]);
    setModalVisible(true);
  }

  function openEditModal(category: financialCategory) {
    setEditingCategory(category);
    setName(category.name);
    setSelectedIcon(getCategoryIconName(category.icon));
    setSelectedColor(category.color ?? colorOptions[0]);
    setModalVisible(true);
  }

  function closeModal() {
    if (saving) return;

    setModalVisible(false);
    setEditingCategory(null);
  }

  async function handleSave() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      Alert.alert(
        t("categories.validation.title", {
          defaultValue: "Invalid category name",
        }),
        t("categories.validation.nameRequired", {
          defaultValue: "Please enter a category name.",
        }),
      );
      return;
    }

    try {
      setSaving(true);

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

      await fetchCategories();
    } catch (error) {
      Alert.alert(
        t("categories.error.title", {
          defaultValue: "Something went wrong",
        }),
        error instanceof Error ? error.message : t("common.tryAgain"),
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(category: financialCategory) {
    try {
      await archiveCategory(category.id);
      await fetchCategories();
    } catch (error) {
      Alert.alert(
        t("categories.error.title", {
          defaultValue: "Something went wrong",
        }),
        error instanceof Error ? error.message : t("common.tryAgain"),
      );
    }
  }

  function confirmArchive(category: financialCategory) {
    Alert.alert(
      t("categories.archive.title", {
        defaultValue: "Archive category?",
      }),
      t("categories.archive.message", {
        name: category.name,
        defaultValue: `Are you sure you want to archive "${category.name}"? It will no longer be available for new transactions.`,
      }),
      [
        {
          text: t("common.cancel"),
          style: "cancel",
        },
        {
          text: t("categories.archive.confirm", {
            defaultValue: "Archive",
          }),
          style: "destructive",
          onPress: () => {
            void handleArchive(category);
          },
        },
      ],
    );
  }

  function showCategoryActions(category: financialCategory) {
    Alert.alert(category.name, undefined, [
      {
        text: t("categories.edit", { defaultValue: "Edit" }),
        onPress: () => openEditModal(category),
      },
      {
        text: t("categories.archive.action", {
          defaultValue: "Archive",
        }),
        style: "destructive",
        onPress: () => confirmArchive(category),
      },
      {
        text: t("common.cancel"),
        style: "cancel",
      },
    ]);
  }

  function renderCategory(category: financialCategory) {
    const CategoryIcon = getIconComponent(category.icon);

    return (
      <View key={category.id} style={styles.categoryRow}>
        <View
          style={[
            styles.categoryIcon,
            {
              backgroundColor: category.color ?? colors.primary,
            },
          ]}
        >
          <CategoryIcon size={19} color={colors.surface} />
        </View>

        <View style={styles.categoryInfo}>
          <Text style={styles.categoryName} numberOfLines={1}>
            {category.name}
          </Text>

          <Text style={styles.categoryDescription}>
            {category.isDefault
              ? t("categories.defaultCategory", {
                  defaultValue: "Default category",
                })
              : t("categories.customCategory", {
                  defaultValue: "Custom category",
                })}
          </Text>
        </View>

        {category.isDefault ? (
          <View style={styles.defaultBadge}>
            <Text style={styles.defaultBadgeText}>
              {t("categories.default", { defaultValue: "Default" })}
            </Text>
          </View>
        ) : (
          <Pressable
            onPress={() => showCategoryActions(category)}
            hitSlop={10}
            style={styles.moreButton}
            accessibilityRole="button"
            accessibilityLabel={`Actions for ${category.name}`}
          >
            <AppIcon
              name="more-horizontal"
              size={21}
              color={colors.textSecondary}
            />
          </Pressable>
        )}
      </View>
    );
  }

  return (
    <SafeScreen backgroundColor={colors.background} edges={["bottom"]}>
      <View style={styles.container}>
        <View style={styles.intro}>
          <Text style={styles.subtitle}>
            {t("categories.subtitle", {
              defaultValue:
                "Organize your income and expenses with categories that work for you.",
            })}
          </Text>
        </View>

        {/* Category type selector */}
        <View style={styles.segmentedControl}>
          <Pressable
            onPress={() => setActiveType("expense")}
            style={[
              styles.segment,
              activeType === "expense" && styles.segmentActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                activeType === "expense" && styles.segmentTextActive,
              ]}
            >
              {t("categories.expense", { defaultValue: "Expense" })}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setActiveType("income")}
            style={[
              styles.segment,
              activeType === "income" && styles.segmentActive,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                activeType === "income" && styles.segmentTextActive,
              ]}
            >
              {t("categories.income", { defaultValue: "Income" })}
            </Text>
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.stateText}>
              {t("common.loading", { defaultValue: "Loading..." })}
            </Text>
          </View>
        ) : error ? (
          <View style={styles.centerState}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={() => void fetchCategories()}>
              <Text style={styles.retryText}>
                {t("common.retry", { defaultValue: "Try again" })}
              </Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Default categories */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {t("categories.defaultCategories", {
                    defaultValue: "Default categories",
                  })}
                </Text>
                <Text style={styles.sectionCount}>
                  {defaultCategories.length}
                </Text>
              </View>

              <View style={styles.categoryCard}>
                {defaultCategories.length > 0 ? (
                  defaultCategories.map(renderCategory)
                ) : (
                  <Text style={styles.emptySectionText}>
                    {t("categories.noDefaultCategories", {
                      defaultValue: "No default categories.",
                    })}
                  </Text>
                )}
              </View>
            </View>

            {/* Custom categories */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {t("categories.myCategories", {
                    defaultValue: "My categories",
                  })}
                </Text>
                <Text style={styles.sectionCount}>
                  {customCategories.length}
                </Text>
              </View>

              <View style={styles.categoryCard}>
                {customCategories.length > 0 ? (
                  customCategories.map(renderCategory)
                ) : (
                  <View style={styles.emptyCustom}>
                    <View style={styles.emptyIcon}>
                      <AppIcon
                        name="tag"
                        size={23}
                        color={colors.primary}
                        background={false}
                      />
                    </View>

                    <Text style={styles.emptyTitle}>
                      {t("categories.empty.title", {
                        defaultValue: "No custom categories yet",
                      })}
                    </Text>

                    <Text style={styles.emptyDescription}>
                      {t("categories.empty.description", {
                        defaultValue:
                          "Create your own category to organize your finances your way.",
                      })}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <Text style={styles.footerNote}>
              {t("categories.footerNote", {
                defaultValue:
                  "Default categories cannot be edited. Archived categories are hidden from new transactions, but existing records are preserved.",
              })}
            </Text>
          </ScrollView>
        )}

        {/* Add category button */}
        <View style={styles.bottomAction}>
          <Pressable
            onPress={openCreateModal}
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <AppIcon name="plus" size={20} color={colors.surface} />
            <Text style={styles.addButtonText}>
              {t("categories.add", { defaultValue: "Add Category" })}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Create / Edit category modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingCategory
                    ? t("categories.editTitle", {
                        defaultValue: "Edit category",
                      })
                    : t("categories.createTitle", {
                        defaultValue: "New category",
                      })}
                </Text>

                <Text style={styles.modalSubtitle}>
                  {activeType === "expense"
                    ? t("categories.expense", { defaultValue: "Expense" })
                    : t("categories.income", { defaultValue: "Income" })}
                </Text>
              </View>

              <Pressable
                onPress={closeModal}
                disabled={saving}
                style={styles.closeButton}
              >
                <AppIcon name="x" size={21} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.inputLabel}>
                {t("categories.name", { defaultValue: "Category name" })}
              </Text>

              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t("categories.namePlaceholder", {
                  defaultValue: "e.g. Transportation",
                })}
                placeholderTextColor={colors.textSecondary}
                maxLength={40}
                autoCapitalize="words"
                style={styles.nameInput}
              />

              <View style={styles.pickerSection}>
                <Text style={styles.inputLabel}>
                  {t("categories.chooseIcon", {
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
                        style={[
                          styles.iconOption,
                          selected && {
                            backgroundColor: selectedColor,
                            borderColor: selectedColor,
                          },
                        ]}
                      >
                        <Icon
                          size={21}
                          color={
                            selected ? colors.surface : colors.textSecondary
                          }
                        />
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.pickerSection}>
                <Text style={styles.inputLabel}>
                  {t("categories.chooseColor", {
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
                        style={[styles.colorOption, { backgroundColor: color }]}
                        accessibilityRole="button"
                        accessibilityLabel={`Select color ${color}`}
                      >
                        {selected && (
                          <AppIcon
                            name="check"
                            size={19}
                            color={colors.surface}
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                onPress={closeModal}
                disabled={saving}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>
                  {t("common.cancel")}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleSave()}
                disabled={saving}
                style={({ pressed }) => [
                  styles.saveButton,
                  pressed && styles.buttonPressed,
                  saving && styles.buttonDisabled,
                ]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={colors.surface} />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingCategory
                      ? t("common.save", { defaultValue: "Save changes" })
                      : t("categories.create", { defaultValue: "Create" })}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: spacing.lg,
  },

  intro: {
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },

  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 21,
  },

  segmentedControl: {
    flexDirection: "row",
    padding: 4,
    borderRadius: radius.lg,
    backgroundColor: colors.border,
    marginBottom: spacing.lg,
  },

  segment: {
    flex: 1,
    minHeight: 42,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: radius.md,
  },

  segmentActive: {
    backgroundColor: colors.surface,
  },

  segmentText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },

  segmentTextActive: {
    color: colors.primary,
  },

  list: {
    flex: 1,
  },

  listContent: {
    paddingBottom: spacing.md,
    gap: spacing.xl,
  },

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
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },

  sectionCount: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
  },

  categoryCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },

  categoryRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },

  categoryIcon: {
    width: 42,
    height: 42,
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
    backgroundColor: colors.primaryLight,
  },

  defaultBadgeText: {
    color: colors.primary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  moreButton: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
  },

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
    width: 52,
    height: 52,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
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

  footerNote: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    lineHeight: 19,
    paddingHorizontal: spacing.xs,
  },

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
    color: colors.primary,
    fontFamily: fonts.body.semibold,
    fontSize: typography.size.md,
  },

  bottomAction: {
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },

  addButton: {
    minHeight: 54,
    borderRadius: radius.lg,
    backgroundColor: colors.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },

  addButtonText: {
    color: colors.surface,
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
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },

  modalContent: {
    maxHeight: "90%",
    backgroundColor: colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },

  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.lg,
  },

  modalTitle: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontFamily: fonts.display.semibold,
  },

  modalSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    marginTop: spacing.xs,
  },

  closeButton: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },

  inputLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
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
    gap: spacing.md,
  },

  colorOption: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },

  modalActions: {
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.xl,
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
    backgroundColor: colors.primary,
  },

  saveButtonText: {
    color: colors.surface,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
});
