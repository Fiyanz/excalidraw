import { apiRequest } from "./httpClient";

export interface WorkspaceVersionSummary {
  id: string;
  workspaceId: string;
  createdBy: string | null;
  versionNumber: number;
  label: string | null;
  isAuto: boolean;
  thumbnail: string | null;
  elementCount: number;
  createdAt: string;
}

export interface WorkspaceVersionDetail extends WorkspaceVersionSummary {
  sceneData: {
    elements: unknown[];
    appState: Record<string, unknown>;
  };
}

export const versionsApi = {
  list(workspaceId: string): Promise<WorkspaceVersionSummary[]> {
    return apiRequest(`/api/workspaces/${workspaceId}/versions`);
  },

  createSnapshot(
    workspaceId: string,
    input: {
      label: string;
      elements: unknown[];
      appState: Record<string, unknown>;
      thumbnail?: string | null;
    },
  ): Promise<WorkspaceVersionSummary> {
    return apiRequest(`/api/workspaces/${workspaceId}/versions`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  getVersion(
    workspaceId: string,
    versionId: string,
  ): Promise<WorkspaceVersionDetail> {
    return apiRequest(`/api/workspaces/${workspaceId}/versions/${versionId}`);
  },

  restoreVersion(workspaceId: string, versionId: string): Promise<unknown> {
    return apiRequest(
      `/api/workspaces/${workspaceId}/versions/${versionId}/restore`,
      { method: "POST" },
    );
  },

  deleteVersion(
    workspaceId: string,
    versionId: string,
  ): Promise<{ success: boolean }> {
    return apiRequest(`/api/workspaces/${workspaceId}/versions/${versionId}`, {
      method: "DELETE",
    });
  },
};
