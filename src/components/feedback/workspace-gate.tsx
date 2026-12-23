import { useEffect, type ReactNode } from "react";

import { useRouter } from "expo-router";

import {
  AlertCircle,
  BriefcaseBusiness,
  Plus,
  RefreshCw,
} from "lucide-react-native";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors, fonts, radius, spacing, typography } from "@/constants/theme";
import { useWorkspaceAccent } from "@/hooks/use-workspace-accent";

import { useFinanceStore } from "@/stores/use-finance-store";
import { useWorkspaceStore } from "@/stores/use-workspace-store";

type WorkspaceGateProps = {
  children: ReactNode;
};

export function WorkspaceGate({ children }: WorkspaceGateProps) {
  const router = useRouter();
  const accent = useWorkspaceAccent();

  // Workspace
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const loading = useWorkspaceStore((state) => state.loading);
  const initialized = useWorkspaceStore((state) => state.initialized);
  const error = useWorkspaceStore((state) => state.error);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );

  // Finance
  const fetchAccounts = useFinanceStore((state) => state.fetchAccounts);
  const fetchTransactions = useFinanceStore((state) => state.fetchTransactions);

  // Fetch finance data in the background whenever the active workspace changes.
  useEffect(() => {
    if (!activeWorkspaceId) return;

    void fetchAccounts(activeWorkspaceId);
    void fetchTransactions(activeWorkspaceId);
  }, [activeWorkspaceId, fetchAccounts, fetchTransactions]);

  // Workspace loading
  if (loading || !initialized) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={accent.accent} />
        <Text style={styles.loadingText}>Loading workspaces...</Text>
      </View>
    );
  }

  // Workspace error
  if (error) {
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.errorIconContainer}>
          <AlertCircle size={36} color={colors.danger} />
        </View>

        <Text style={styles.title}>Unable to load workspaces</Text>

        <Text style={styles.description}>
          Something went wrong while loading your workspaces. Please check your
          connection and try again.
        </Text>

        <Pressable
          style={[styles.createButton, { backgroundColor: accent.accent }]}
          accessibilityRole="button"
          accessibilityLabel="Retry loading workspaces"
          onPress={() => fetchWorkspaces()}
        >
          <RefreshCw size={18} color="#FFFFFF" />
          <Text style={styles.createButtonText}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  // No workspace
  if (workspaces.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <View style={[styles.iconContainer, { backgroundColor: accent.accentLight }]}>
          <BriefcaseBusiness size={36} color={accent.accent} />
        </View>

        <Text style={styles.title}>Create your first workspace</Text>

        <Text style={styles.description}>
          Before you can manage your finances, you need to create a workspace.
          Choose a name and country to get started.
        </Text>

        <Pressable
          style={[styles.createButton, { backgroundColor: accent.accent }]}
          accessibilityRole="button"
          accessibilityLabel="Create your first workspace"
          onPress={() => router.push("/workspaces/new")}
        >
          <Plus size={20} color="#FFFFFF" />
          <Text style={styles.createButtonText}>Create workspace</Text>
        </Pressable>
      </View>
    );
  }

  // Wait until the active workspace is available.
  if (!workspaces.some((item) => item.id === activeWorkspaceId)) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={accent.accent} />
        <Text style={styles.loadingText}>Preparing your workspace...</Text>
      </View>
    );
  }

  // Render immediately. Finance data loads independently in the background.
  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    marginTop: spacing.md,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: radius.xl,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: radius.xl,
    backgroundColor: "#FCE8E6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  title: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontFamily: fonts.display.bold,
    textAlign: "center",
  },
  description: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 22,
    textAlign: "center",
    marginTop: spacing.sm,
    maxWidth: 300,
  },
  createButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    minHeight: 52,
    borderRadius: radius.lg,
    marginTop: spacing.xl,
  },
  createButtonText: {
    color: "#FFFFFF",
    fontSize: typography.size.md,
    fontFamily: fonts.body.semibold,
  },
});
