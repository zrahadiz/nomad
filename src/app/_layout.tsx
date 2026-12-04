import { useEffect, useState } from "react";

import { i18nReady } from "@/i18n";
import { SplashScreen, Stack } from "expo-router";
import { useTranslation } from "react-i18next";

import { ActivityIndicator, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { colors, fonts, typography } from "@/constants/theme";

import { useBrandFonts } from "@/hooks/use-brand-fonts";

import { useAuthStore } from "@/stores/use-auth-store";

import { AuthProvider } from "@/components/auth/auth-provider";
import { FeedbackProvider } from "@/components/feedback/feedback-provider";

// Keep the native splash visible until the brand fonts are loaded.
SplashScreen.preventAutoHideAsync();

// Shared header options for every modal screen (previously repeated per screen).
const modalHeaderOptions = {
  headerShown: true,
  presentation: "modal",
  headerStyle: {
    backgroundColor: colors.background,
  },
  headerTintColor: colors.text,
  headerShadowVisible: false,
  headerTitleStyle: {
    fontFamily: fonts.display.semibold,
    fontSize: typography.size.lg,
    color: colors.text,
  },
} as const;

function RootNavigator() {
  const { t } = useTranslation();
  const session = useAuthStore((state) => state.session);
  const initialized = useAuthStore((state) => state.initialized);

  const [languageInitialized, setLanguageInitialized] = useState(false);

  useEffect(() => {
    let mounted = true;

    i18nReady.then(() => {
      if (mounted) {
        setLanguageInitialized(true);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  if (!initialized || !languageInitialized) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const isAuthenticated = Boolean(session);

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="auth/callback" />
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding/index" />

      {/* Public authentication screens */}
      <Stack.Protected guard={!isAuthenticated} redirectTo="/">
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      {/* Private application screens */}
      <Stack.Protected guard={isAuthenticated} redirectTo="/onboarding">
        <Stack.Screen name="(tabs)" />

        <Stack.Screen
          name="workspaces/new"
          options={{
            ...modalHeaderOptions,
            title: t("workspace.create.title"),
          }}
        />

        <Stack.Screen
          name="workspaces/edit"
          options={{
            ...modalHeaderOptions,
            title: t("workspace.edit.title"),
          }}
        />

        <Stack.Screen
          name="currency-converter/index"
          options={{
            ...modalHeaderOptions,
            title: t("currency.title"),
          }}
        />

        <Stack.Screen
          name="transactions/[id]"
          options={{
            ...modalHeaderOptions,
            title: t("transactions.details.title"),
          }}
        />

        <Stack.Screen
          name="transactions/new"
          options={{
            ...modalHeaderOptions,
            title: t("transactions.accessibility.add"),
          }}
        />

        <Stack.Screen
          name="transactions/edit/[id]"
          options={{
            ...modalHeaderOptions,
            title: t("transactions.edit.title"),
          }}
        />

        <Stack.Screen
          name="accounts/new"
          options={{
            ...modalHeaderOptions,
            title: "Add account",
          }}
        />

        <Stack.Screen
          name="accounts/list"
          options={{
            ...modalHeaderOptions,
            title: "Accounts",
          }}
        />

        <Stack.Screen
          name="accounts/[id]/edit"
          options={{
            ...modalHeaderOptions,
            title: "Edit account",
          }}
        />

        <Stack.Screen
          name="budget/new"
          options={{
            ...modalHeaderOptions,
            title: t("budget.create.title"),
          }}
        />

        <Stack.Screen
          name="budget/manage"
          options={{
            ...modalHeaderOptions,
            title: t("budget.manage.title"),
          }}
        />

        <Stack.Screen
          name="settings/profile"
          options={{
            ...modalHeaderOptions,
            title: t("settings.profile.title"),
          }}
        />

        <Stack.Screen
          name="settings/change-password"
          options={{
            ...modalHeaderOptions,
            title: t("settings.changePassword.title"),
          }}
        />

        <Stack.Screen
          name="settings/language"
          options={{
            ...modalHeaderOptions,
            title: t("settings.language.title"),
          }}
        />

        <Stack.Screen
          name="settings/categories"
          options={{
            ...modalHeaderOptions,
            title: t("settings.categories.title"),
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const fontsReady = useBrandFonts();

  useEffect(() => {
    if (fontsReady) {
      SplashScreen.hideAsync();
    }
  }, [fontsReady]);

  // Render nothing until fonts are ready (native splash stays visible).
  if (!fontsReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <AuthProvider>
          {/* Branded alerts and toasts render above every screen */}
          <FeedbackProvider>
            <RootNavigator />
          </FeedbackProvider>
        </AuthProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
