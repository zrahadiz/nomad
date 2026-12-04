import { useRef, useState, type ComponentRef } from "react";

import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { AlertTriangle, Camera } from "lucide-react-native";

import { useTranslation } from "react-i18next";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { useProfileStore } from "@/stores/use-profile-store";

import { getInitials } from "@/lib/helper/get-initials";
import {
  deleteAvatar,
  updateMyProfile,
  uploadAvatar,
} from "@/services/profile-service";

import { feedback } from "@/lib/helper/feedback";

export default function ProfileScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const profile = useProfileStore((state) => state.profile);
  const setProfile = useProfileStore((state) => state.setProfile);

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [selectedImage, setSelectedImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);

  // Inline validation: message shown under the name field.
  const [nameError, setNameError] = useState<string | undefined>();
  const [nameFocused, setNameFocused] = useState(false);
  const nameRef = useRef<ComponentRef<typeof TextInput>>(null);

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

  const avatarUrl = profile?.avatar_url;
  const displayName = profile?.full_name || t("settings.profile.defaultName");
  const initials = getInitials(displayName);

  async function handlePickImage() {
    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        feedback.alert(
          t("settings.profile.permissionRequired"),
          t("settings.profile.photoPermissionMessage"),
          undefined,
          { tone: "warning" },
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0]);
      }
    } catch (error) {
      feedback.alert(
        t("settings.profile.photoError"),
        error instanceof Error ? error.message : t("common.tryAgain"),
        undefined,
        { tone: "error" },
      );
    }
  }

  async function handleSaveProfile() {
    if (saving) return;

    const trimmedName = fullName.trim();

    if (!trimmedName) {
      setNameError(t("settings.profile.nameRequired"));
      nameRef.current?.focus();
      return;
    }

    const oldAvatarUrl = profile?.avatar_url ?? null;
    let uploadedAvatarUrl: string | null = null;
    let profileUpdated = false;

    try {
      setSaving(true);

      let newAvatarUrl = oldAvatarUrl;

      // 1. Upload the new photo, if selected
      if (selectedImage) {
        uploadedAvatarUrl = await uploadAvatar(
          selectedImage.uri,
          selectedImage.mimeType,
        );

        newAvatarUrl = uploadedAvatarUrl;
      }

      // 2. Update the database
      const updatedProfile = await updateMyProfile({
        full_name: trimmedName,
        avatar_url: newAvatarUrl,
      });

      profileUpdated = true;

      // 3. Update Zustand
      setProfile(updatedProfile);

      // 4. Delete the old avatar after the update succeeds
      if (selectedImage && oldAvatarUrl && oldAvatarUrl !== newAvatarUrl) {
        try {
          await deleteAvatar(oldAvatarUrl);
        } catch (error) {
          console.warn("Failed to delete old avatar:", error);
        }
      }

      feedback.toast(t("settings.profile.success"), { tone: "success" });
      router.back();
    } catch (error) {
      // Clean up the new upload if the database update failed
      if (!profileUpdated && uploadedAvatarUrl) {
        try {
          await deleteAvatar(uploadedAvatarUrl);
        } catch (cleanupError) {
          console.warn("Failed to clean up new avatar:", cleanupError);
        }
      }

      feedback.alert(
        t("settings.profile.updateFailed"),
        error instanceof Error ? error.message : t("common.tryAgain"),
        undefined,
        { tone: "error" },
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAwareScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.photoSection}>
        <Pressable
          onPress={handlePickImage}
          style={styles.photoPicker}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel={t("settings.profile.changePhoto")}
        >
          {selectedImage?.uri || avatarUrl ? (
            <Image
              source={{ uri: selectedImage?.uri ?? avatarUrl! }}
              style={styles.photoPreview}
            />
          ) : (
            <View
              style={[
                styles.photoFallback,
                { backgroundColor: accent.accentLight },
              ]}
            >
              <Text
                style={[styles.photoInitials, { color: accent.accentDark }]}
              >
                {initials || "N"}
              </Text>
            </View>
          )}

          <View style={[styles.cameraIcon, { backgroundColor: accent.accent }]}>
            <Camera size={15} color={accent.onAccent} />
          </View>
        </Pressable>

        <Text style={[styles.photoHint, { color: accent.accentDark }]}>
          {t("settings.profile.changePhoto")}
        </Text>
      </View>

      <Text style={styles.inputLabel}>{t("settings.profile.fullName")}</Text>

      <TextInput
        value={fullName}
        ref={nameRef}
        onChangeText={(value) => {
          setFullName(value);
          setNameError(undefined);
        }}
        onFocus={() => setNameFocused(true)}
        onBlur={() => setNameFocused(false)}
        returnKeyType="done"
        onSubmitEditing={() => void handleSaveProfile()}
        placeholder={t("settings.profile.namePlaceholder")}
        placeholderTextColor={colors.textSecondary}
        style={[
          styles.input,
          nameFocused && { borderColor: accent.accent },
          nameError ? styles.inputError : null,
        ]}
        accessibilityLabel={t("settings.profile.fullName")}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={100}
        editable={!saving}
      />

      <FieldError message={nameError} />

      <Pressable
        onPress={handleSaveProfile}
        style={({ pressed }) => [
          styles.saveButton,
          { backgroundColor: pressed ? accent.accentDark : accent.accent },
          saving && styles.disabledButton,
        ]}
        disabled={saving}
        accessibilityRole="button"
        accessibilityState={{ disabled: saving, busy: saving }}
      >
        <Text style={[styles.saveButtonText, { color: accent.onAccent }]}>
          {saving ? t("common.saving") : t("settings.profile.saveChanges")}
        </Text>
      </Pressable>
    </KeyboardAwareScrollView>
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
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  photoSection: {
    alignItems: "center",
    marginBottom: spacing.xxl,
  },
  photoPicker: {
    position: "relative",
  },
  photoPreview: {
    width: 104,
    height: 104,
    borderRadius: radius.full,
  },
  photoFallback: {
    width: 104,
    height: 104,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  photoInitials: {
    color: colors.primary,
    fontSize: typography.size.xxxl,
    fontFamily: fonts.display.bold,
  },
  cameraIcon: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  photoHint: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    fontFamily: fonts.body.semibold,
    marginTop: spacing.sm,
  },
  inputLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    marginBottom: spacing.sm,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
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
  saveButton: {
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 54,
    marginTop: spacing.xl,
  },
  saveButtonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
  disabledButton: {
    opacity: 0.6,
  },
});
