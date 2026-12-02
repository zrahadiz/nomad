import { useRef, useState, type ComponentRef } from "react";

import { Link } from "expo-router";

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

import { GoogleButton } from "@/components/auth/google-button";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";

import { signIn, signInWithGoogle } from "@/services/auth-service";

import { feedback } from "@/lib/helper/feedback";

type FieldKey = "email" | "password";

export default function SignInScreen() {
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Inline validation: one message per field, shown under that field.
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const clearError = (field: FieldKey) => {
    setErrors((current) => {
      if (!current[field]) return current;

      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  async function handleSignIn() {
    if (loading) return;

    const missing = t("auth.signIn.alerts.missingInformationMessage");

    const nextErrors: Partial<Record<FieldKey, string>> = {};

    if (!email.trim()) nextErrors.email = missing;
    if (!password) nextErrors.password = missing;

    setErrors(nextErrors);

    // Focus the first field with an error (the keyboard-aware scroll view
    // brings the focused input into view).
    if (nextErrors.email) {
      emailRef.current?.focus();
      return;
    }

    if (nextErrors.password) {
      passwordRef.current?.focus();
      return;
    }

    try {
      setLoading(true);
      await signIn(email, password);
    } catch (error) {
      feedback.alert(
        t("auth.signIn.alerts.signInFailedTitle"),
        error instanceof Error
          ? error.message
          : t("auth.signIn.alerts.tryAgain"),
        undefined,
        { tone: "error" },
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    try {
      setLoading(true);
      await signInWithGoogle();
    } catch (error) {
      feedback.alert(
        t("auth.signIn.alerts.googleSignInFailedTitle"),
        error instanceof Error
          ? error.message
          : t("auth.signIn.alerts.tryAgain"),
        undefined,
        { tone: "error" },
      );
    } finally {
      setLoading(false);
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
      {/* Brand */}
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>N</Text>
        </View>

        <Text style={styles.appName}>nomad.</Text>
        <Text style={styles.tagline}>{t("auth.signIn.tagline")}</Text>
      </View>

      <View style={styles.form}>
        {/* Heading */}
        <View style={styles.headingGroup}>
          <Text style={styles.heading}>{t("auth.signIn.welcomeBack")}</Text>
          <Text style={styles.subtitle}>{t("auth.signIn.subtitle")}</Text>
        </View>

        {/* Fields */}
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>{t("auth.signIn.emailAddress")}</Text>
          <TextInput
            ref={emailRef}
            style={[styles.input, errors.email && styles.inputError]}
            placeholder={t("auth.signIn.emailPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              clearError("email");
            }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!loading}
            accessibilityLabel={t("auth.signIn.emailAddress")}
          />
          <FieldError message={errors.email} />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>{t("auth.signIn.password")}</Text>

          <View
            style={[styles.passwordField, errors.password && styles.inputError]}
          >
            <TextInput
              ref={passwordRef}
              style={styles.passwordInput}
              placeholder={t("auth.signIn.passwordPlaceholder")}
              placeholderTextColor={colors.textSecondary}
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                clearError("password");
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="done"
              editable={!loading}
              onSubmitEditing={handleSignIn}
              accessibilityLabel={t("auth.signIn.password")}
            />

            <Pressable
              onPress={() => setShowPassword((value) => !value)}
              hitSlop={8}
              style={styles.eyeButton}
              accessibilityRole="button"
              accessibilityLabel={
                showPassword
                  ? t("auth.signIn.hidePassword")
                  : t("auth.signIn.showPassword")
              }
            >
              {showPassword ? (
                <EyeOff size={20} color={colors.textSecondary} />
              ) : (
                <Eye size={20} color={colors.textSecondary} />
              )}
            </Pressable>
          </View>
          <FieldError message={errors.password} />
        </View>

        {/* Actions */}
        <Pressable
          style={({ pressed }) => [
            styles.button,
            pressed && styles.buttonPressed,
            loading && styles.disabled,
          ]}
          onPress={handleSignIn}
          disabled={loading}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading, busy: loading }}
        >
          {loading ? (
            <ActivityIndicator color={colors.textOnPrimary} />
          ) : (
            <Text style={styles.buttonText}>{t("auth.signIn.signIn")}</Text>
          )}
        </Pressable>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{t("auth.signIn.or")}</Text>
          <View style={styles.dividerLine} />
        </View>

        <GoogleButton loading={loading} onPress={handleGoogleSignIn} />

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>{t("auth.signIn.newToNomad")} </Text>
          <Link href="/register" style={styles.link}>
            {t("auth.signIn.createAccount")}
          </Link>
        </View>
      </View>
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
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.xl,
    paddingVertical: spacing.xxxl,
  },

  /* Brand */
  brand: {
    alignItems: "center",
    marginBottom: spacing.xxl,
  },

  logo: {
    width: 60,
    height: 60,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.md,
  },

  logoText: {
    color: colors.textOnPrimary,
    fontSize: 34,
    fontFamily: fonts.display.bold,
  },

  appName: {
    fontSize: typography.size.xxxl,
    fontFamily: fonts.display.bold,
    color: colors.primary,
    letterSpacing: -1,
  },

  tagline: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    textAlign: "center",
  },

  /* Form */
  form: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    gap: spacing.lg,
  },

  headingGroup: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },

  heading: {
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
    color: colors.text,
  },

  subtitle: {
    fontSize: typography.size.sm,
    color: colors.textSecondary,
    lineHeight: 21,
  },

  fieldGroup: {
    gap: spacing.sm,
  },

  label: {
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
    color: colors.text,
  },

  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    height: 52,
    fontSize: typography.size.md,
    color: colors.text,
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

  passwordField: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    height: 52,
  },

  passwordInput: {
    flex: 1,
    height: "100%",
    fontSize: typography.size.md,
    color: colors.text,
  },

  eyeButton: {
    paddingLeft: spacing.sm,
  },

  /* Actions */
  button: {
    height: 54,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.xs,
  },

  buttonPressed: {
    backgroundColor: colors.primaryDark,
  },

  disabled: {
    opacity: 0.65,
  },

  buttonText: {
    color: colors.textOnPrimary,
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },

  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },

  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },

  dividerText: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    fontFamily: fonts.body.semibold,
  },

  /* Footer */
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.sm,
  },

  footerText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },

  link: {
    color: colors.primary,
    fontSize: typography.size.sm,
    fontFamily: fonts.body.semibold,
  },
});
