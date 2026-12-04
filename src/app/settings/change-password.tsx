import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type RefObject,
} from "react";

import { useRouter } from "expo-router";
import { AlertTriangle, Eye, EyeOff } from "lucide-react-native";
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

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import {
  changePassword,
  hasEmailIdentity,
  setPassword,
} from "@/services/auth-service";

import { feedback } from "@/lib/helper/feedback";

type textInputRef = ComponentRef<typeof TextInput>;

type FieldKey = "currentPassword" | "newPassword" | "confirmPassword";

type PasswordFieldProps = {
  inputRef: RefObject<textInputRef | null>;
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  visible: boolean;
  onToggleVisibility: () => void;
  editable: boolean;
  error?: string;
  returnKeyType: "next" | "done";
  onSubmitEditing: () => void;
};

function PasswordField({
  inputRef,
  label,
  value,
  onChangeText,
  placeholder,
  visible,
  onToggleVisibility,
  editable,
  error,
  returnKeyType,
  onSubmitEditing,
}: PasswordFieldProps) {
  const { t } = useTranslation();
  const accent = useWorkspaceAccent();

  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <Text style={styles.inputLabel}>{label}</Text>

      <View
        style={[
          styles.inputContainer,
          focused && { borderColor: accent.accent },
          error ? styles.inputError : null,
        ]}
      >
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          style={styles.input}
          secureTextEntry={!visible}
          autoCapitalize="none"
          autoCorrect={false}
          editable={editable}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
        />

        <Pressable
          onPress={onToggleVisibility}
          style={styles.visibilityButton}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            visible
              ? t("auth.signIn.hidePassword")
              : t("auth.signIn.showPassword")
          }
        >
          {visible ? (
            <EyeOff size={20} color={colors.textSecondary} />
          ) : (
            <Eye size={20} color={colors.textSecondary} />
          )}
        </Pressable>
      </View>

      <FieldError message={error} />
    </View>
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

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { t } = useTranslation();

  // Brand: accent of the active workspace.
  const accent = useWorkspaceAccent();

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

  // Inline validation: one message per field, shown under that field.
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const currentRef = useRef<textInputRef>(null);
  const newRef = useRef<textInputRef>(null);
  const confirmRef = useRef<textInputRef>(null);

  const clearError = (field: FieldKey) => {
    setErrors((current) => {
      if (!current[field]) return current;

      const next = { ...current };
      delete next[field];
      return next;
    });
  };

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
    if (saving) return;

    const nextErrors: Partial<Record<FieldKey, string>> = {};

    if (hasEmail && !currentPassword) {
      nextErrors.currentPassword = t(
        "settings.changePassword.currentPasswordRequired",
      );
    }

    if (!newPassword) {
      nextErrors.newPassword = t("settings.changePassword.newPasswordRequired");
    } else if (newPassword.length < 8) {
      nextErrors.newPassword = t("settings.changePassword.passwordTooShort");
    } else if (hasEmail && currentPassword === newPassword) {
      nextErrors.newPassword = t("settings.changePassword.passwordUnchanged");
    }

    if (newPassword !== confirmPassword) {
      nextErrors.confirmPassword = t(
        "settings.changePassword.passwordMismatch",
      );
    }

    setErrors(nextErrors);

    // Focus the first field with an error (the keyboard-aware scroll view
    // brings the focused input into view).
    if (nextErrors.currentPassword) {
      currentRef.current?.focus();
      return;
    }

    if (nextErrors.newPassword) {
      newRef.current?.focus();
      return;
    }

    if (nextErrors.confirmPassword) {
      confirmRef.current?.focus();
      return;
    }

    try {
      setSaving(true);

      if (hasEmail) {
        await changePassword(currentPassword, newPassword);
      } else {
        await setPassword(newPassword);
      }

      feedback.toast(t("settings.changePassword.success"), {
        tone: "success",
      });
      router.back();
    } catch (error) {
      console.error("Failed to update password:", error);

      feedback.alert(
        t("settings.changePassword.updateFailed"),
        error instanceof Error ? error.message : t("common.tryAgain"),
        undefined,
        { tone: "error" },
      );
    } finally {
      setSaving(false);
    }
  }

  if (loadingIdentity) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={accent.accent} />
      </View>
    );
  }

  if (identityError || hasEmail === null) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>
          {t("settings.changePassword.identityError")}
        </Text>

        <Pressable
          onPress={loadIdentity}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.retryButton,
            { backgroundColor: pressed ? accent.accentDark : accent.accent },
          ]}
        >
          <Text style={[styles.saveButtonText, { color: accent.onAccent }]}>
            {t("common.tryAgain")}
          </Text>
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
          inputRef={currentRef}
          label={t("settings.changePassword.currentPassword")}
          value={currentPassword}
          onChangeText={(value) => {
            setCurrentPassword(value);
            clearError("currentPassword");
          }}
          placeholder={t("settings.changePassword.currentPasswordPlaceholder")}
          visible={showCurrentPassword}
          onToggleVisibility={() =>
            setShowCurrentPassword((previous) => !previous)
          }
          editable={!saving}
          error={errors.currentPassword}
          returnKeyType="next"
          onSubmitEditing={() => newRef.current?.focus()}
        />
      )}

      <PasswordField
        inputRef={newRef}
        label={t("settings.changePassword.newPassword")}
        value={newPassword}
        onChangeText={(value) => {
          setNewPassword(value);
          clearError("newPassword");
        }}
        placeholder={t("settings.changePassword.newPasswordPlaceholder")}
        visible={showNewPassword}
        onToggleVisibility={() => setShowNewPassword((previous) => !previous)}
        editable={!saving}
        error={errors.newPassword}
        returnKeyType="next"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />

      <Text style={styles.helperText}>
        {t("settings.changePassword.passwordHint")}
      </Text>

      <PasswordField
        inputRef={confirmRef}
        label={t("settings.changePassword.confirmPassword")}
        value={confirmPassword}
        onChangeText={(value) => {
          setConfirmPassword(value);
          clearError("confirmPassword");
        }}
        placeholder={t("settings.changePassword.confirmPasswordPlaceholder")}
        visible={showConfirmPassword}
        onToggleVisibility={() =>
          setShowConfirmPassword((previous) => !previous)
        }
        editable={!saving}
        error={errors.confirmPassword}
        returnKeyType="done"
        onSubmitEditing={() => void handleSavePassword()}
      />

      <Pressable
        onPress={handleSavePassword}
        style={({ pressed }) => [
          styles.saveButton,
          { backgroundColor: pressed ? accent.accentDark : accent.accent },
          saving && styles.disabledButton,
        ]}
        disabled={saving}
        accessibilityRole="button"
        accessibilityState={{ disabled: saving, busy: saving }}
      >
        {saving ? (
          <ActivityIndicator color={accent.onAccent} />
        ) : (
          <Text style={[styles.saveButtonText, { color: accent.onAccent }]}>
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
    fontSize: typography.size.sm,
    lineHeight: 21,
    marginBottom: spacing.sm,
  },
  field: {
    gap: spacing.sm,
  },
  inputLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  inputError: {
    borderColor: colors.danger,
  },
  input: {
    flex: 1,
    padding: spacing.lg,
    color: colors.text,
    fontSize: typography.size.md,
  },
  visibilityButton: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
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
  helperText: {
    color: colors.textSecondary,
    fontSize: typography.size.caption,
    marginTop: -spacing.sm,
  },
  saveButton: {
    minHeight: 54,
    padding: spacing.lg,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.md,
  },
  saveButtonText: {
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
  disabledButton: {
    opacity: 0.6,
  },
  errorText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    textAlign: "center",
  },
  retryButton: {
    padding: spacing.lg,
    borderRadius: radius.md,
    marginTop: spacing.lg,
  },
});
