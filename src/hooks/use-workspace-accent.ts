import { getWorkspaceAccent, type WorkspaceAccent } from "@/constants/theme";

import { useWorkspaceStore } from "@/stores/use-workspace-store";

/** The brand accent of the currently active workspace. */
export function useWorkspaceAccent(): WorkspaceAccent {
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const workspaces = useWorkspaceStore((state) => state.workspaces);

  const workspace = workspaces.find((item) => item.id === activeWorkspaceId);

  return getWorkspaceAccent(workspace?.id, workspace?.country_code);
}
