import { Stack } from "expo-router";

import { WorkspaceGate } from "@/components/feedback/workspace-gate";

export default function AccountsLayout() {
  return (
    <WorkspaceGate>
      <Stack screenOptions={{ headerShown: false }} />
    </WorkspaceGate>
  );
}
