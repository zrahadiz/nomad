import { useEffect, useState } from "react";

import { useRouter } from "expo-router";
import { Eye, EyeOff } from "lucide-react-native";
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

import { colors, radius, spacing } from "@/constants/theme";

import {
  changePassword,
  hasEmailIdentity,
  setPassword,
} from "@/services/auth-service";

import { feedback } from "@/lib/helper/feedback";

type PasswordFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  visible: boolean;
  onToggleVisibility: () => void;
  editable: boolean;
};

function PasswordField({
  label,
  value,
  onChangeText,
  placeholder,
  visible,
  onToggleVisibility,
  editable,
}: PasswordFieldProps) {
  return (
    <View>
      <Text style={styles.inputLabel}>{label}</Text>

      <View style={styles.inputContainer}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          editable={editable}
        />

        <Pressable
          onPress={onToggleVisibility}
          style={styles.visibilityButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide password" : "Show password"}
        >
          {visible ? (
            <EyeOff size={20} color={colors.textSecondary} />
          ) : (
            <Eye size={20} color={colors.textSecondary} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  const [hasEmail, setHasEmail] = useState<boolean | null>(null);
  const [identityError, setIdentityError] = useState(false);
  const [loadingIdentity, setLoadingIdentity] = useState(true);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [saving, setSaving] = useState(false);

  async function loadIdentity() {
    try {
      setLoadingIdentity(true);
      setIdentityError(false);

      const result = await hasEmailIdentity();

      setHasEmail(result);
    } catch (error) {
      console.error("Failed to check email identity:", error);
      setIdentityError(true);
    } finally {
      setLoadingIdentity(false);
    }
  }

  useEffect(() => {
    void loadIdentity();
  }, []);

  async function handleSavePassword() {
    if (hasEmail && !currentPassword) {
      feedback.alert(
        t("settings.changePassword.invalidPassword"),
        t("settings.changePassword.currentPasswordRequired"),
      );
      return;
    }

    if (!newPassword) {
      feedback.alert(
        t("settings.changePassword.invalidPassword"),
        t("settings.changePassword.newPasswordRequired"),
      );
      return;
    }

    if (newPassword.length < 8) {
      feedback.alert(
        t("settings.changePassword.invalidPassword"),
        t("settings.changePassword.passwordTooShort"),
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      feedback.alert(
        t("settings.changePassword.invalidPassword"),
        t("settings.changePassword.passwordMismatch"),
      );
      return;
    }

    if (hasEmail && currentPassword === newPassword) {
      feedback.alert(
        t("settings.changePassword.invalidPassword"),
        t("settings.changePassword.passwordUnchanged"),
      );
      return;
    }

    try {
      setSaving(true);

      if (hasEmail) {
        await changePassword(currentPassword, newPassword);
      } else {
        await setPassword(newPassword);
      }

      feedback.alert(
        t("settings.changePassword.success"),
        t("settings.changePassword.updateSuccess"),
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ],
      );
    } catch (error) {
      console.error("Failed to update password:", error);

      feedback.alert(
        t("settings.changePassword.updateFailed"),
        error instanceof Error ? error.message : t("common.tryAgain"),
      );
    } finally {
      setSaving(false);
    }
  }

  if (loadingIdentity) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (identityError || hasEmail === null) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>
          {t("settings.changePassword.identityError")}
        </Text>

        <Pressable onPress={loadIdentity} style={styles.retryButton}>
          <Text style={styles.saveButtonText}>{t("common.tryAgain")}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      bottomOffset={24}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.description}>
        {hasEmail
          ? t("settings.changePassword.description")
          : t("settings.changePassword.setPasswordDescription")}
      </Text>

      {hasEmail && (
        <PasswordField
          label={t("settings.changePassword.currentPassword")}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          placeholder={t("settings.changePassword.currentPasswordPlaceholder")}
          visible={showCurrentPassword}
          onToggleVisibility={() =>
            setShowCurrentPassword((previous) => !previous)
          }
          editable={!saving}
        />
      )}

      <PasswordField
        label={t("settings.changePassword.newPassword")}
        value={newPassword}
        onChangeText={setNewPassword}
        placeholder={t("settings.changePassword.newPasswordPlaceholder")}
        visible={showNewPassword}
        onToggleVisibility={() => setShowNewPassword((previous) => !previous)}
        editable={!saving}
      />

      <Text style={styles.helperText}>
        {t("settings.changePassword.passwordHint")}
      </Text>

      <PasswordField
        label={t("settings.changePassword.confirmPassword")}
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        placeholder={t("settings.changePassword.confirmPasswordPlaceholder")}
        visible={showConfirmPassword}
        onToggleVisibility={() =>
          setShowConfirmPassword((previous) => !previous)
        }
        editable={!saving}
      />

      <Pressable
        onPress={handleSavePassword}
        style={[styles.saveButton, saving && styles.disabledButton]}
        disabled={saving}
      >
        {saving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.saveButtonText}>
            {hasEmail
              ? t("settings.changePassword.saveChanges")
              : t("settings.changePassword.setPassword")}
          </Text>
        )}
      </Pressable>
    </KeyboardAwareScrollView>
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
    gap: spacing.lg,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  description: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: spacing.sm,
  },
  inputLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
    marginBottom: spacing.sm,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  input: {
    flex: 1,
    padding: spacing.lg,
    color: colors.text,
    fontSize: 15,
  },
  visibilityButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  helperText: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: -spacing.sm,
  },
  saveButton: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    marginTop: spacing.md,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  disabledButton: {
    opacity: 0.6,
  },
  errorText: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
  },
  retryButton: {
    padding: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    marginTop: spacing.lg,
  },
});
