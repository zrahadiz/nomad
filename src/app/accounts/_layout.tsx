import { Stack, useRouter } from "expo-router";
import { ArrowLeft } from "lucide-react-native";
import { Pressable } from "react-native";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";
import { colors, fonts, spacing, typography } from "@/constants/theme";

export default function AccountsLayout() {
  const router = useRouter();

  return (
    <WorkspaceGate>
      <Stack
        screenOptions={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          headerTitleStyle: {
            fontFamily: fonts.display.semibold,
            fontSize: typography.size.lg,
            color: colors.text,
          },
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => router.back()}
              hitSlop={spacing.sm}
            >
              <ArrowLeft color={colors.text} size={24} />
            </Pressable>
          ),
        }}
      >
        <Stack.Screen name="new" options={{ title: "Add account" }} />
        <Stack.Screen name="list" options={{ title: "Accounts" }} />
        <Stack.Screen name="[id]/edit" options={{ title: "Edit account" }} />
      </Stack>
    </WorkspaceGate>
  );
}
