import { apiRequest } from "./httpClient";

export interface FolderItem {
  id: string;
  userId: string;
  parentId: string | null;
  name: string;
  color: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceSummary {
  id: string;
  userId: string;
  folderId: string | null;
  name: string;
  presentationOrder: string[];
  thumbnail: string | null;
  elementCount: number;
  shareToken: string | null;
  isPublic: boolean;
  lastSavedAt: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceStoredFile {
  workspaceId: string;
  id: string;
  mimeType: string;
  dataUrl: string | null;
  blobUrl: string | null;
  sizeBytes: number;
}

export interface WorkspaceDetail extends WorkspaceSummary {
  scene: {
    elements: unknown[];
    appState: Record<string, unknown>;
  };
  files: WorkspaceStoredFile[];
}

export interface SharedWorkspaceDetail {
  id: string;
  name: string;
  presentationOrder: string[];
  updatedAt: string;
  scene: {
    elements: unknown[];
    appState: Record<string, unknown>;
  };
  files: WorkspaceStoredFile[];
}

export interface ListWorkspacesQuery {
  folderId?: string | null;
  query?: string;
  sort?: "updatedAt" | "name";
  trash?: boolean;
}

export const workspaceApi = {
  listFolders(): Promise<FolderItem[]> {
    return apiRequest("/api/folders");
  },

  createFolder(input: {
    name: string;
    parentId?: string | null;
    color?: string | null;
  }): Promise<FolderItem> {
    return apiRequest("/api/folders", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  updateFolder(
    id: string,
    patch: {
      name?: string;
      parentId?: string | null;
      color?: string | null;
      sortOrder?: number;
    },
  ): Promise<FolderItem> {
    return apiRequest(`/api/folders/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  deleteFolder(id: string): Promise<{ success: boolean }> {
    return apiRequest(`/api/folders/${id}`, { method: "DELETE" });
  },

  listWorkspaces(
    filter: ListWorkspacesQuery = {},
  ): Promise<WorkspaceSummary[]> {
    const params = new URLSearchParams();
    if (filter.folderId) {
      params.set("folderId", filter.folderId);
    }
    if (filter.query?.trim()) {
      params.set("q", filter.query.trim());
    }
    if (filter.sort) {
      params.set("sort", filter.sort);
    }
    if (filter.trash) {
      params.set("trash", "true");
    }
    const qs = params.toString();
    return apiRequest(`/api/workspaces${qs ? `?${qs}` : ""}`);
  },

  createWorkspace(input: {
    name: string;
    folderId?: string | null;
    sceneData?: { elements: unknown[]; appState: Record<string, unknown> };
    presentationOrder?: string[];
    thumbnail?: string | null;
  }): Promise<WorkspaceSummary> {
    return apiRequest("/api/workspaces", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  loadWorkspace(id: string): Promise<WorkspaceDetail> {
    return apiRequest(`/api/workspaces/${id}`);
  },

  saveWorkspace(
    id: string,
    payload: {
      name?: string;
      elements: unknown[];
      appState: Record<string, unknown>;
      presentationOrder?: string[];
      thumbnail?: string | null;
    },
  ): Promise<WorkspaceSummary> {
    return apiRequest(`/api/workspaces/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  updateWorkspaceMeta(
    id: string,
    patch: {
      name?: string;
      folderId?: string | null;
      isPublic?: boolean;
      regenerateShareToken?: boolean;
      restore?: boolean;
    },
  ): Promise<WorkspaceSummary> {
    return apiRequest(`/api/workspaces/${id}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  deleteWorkspace(
    id: string,
    permanent = false,
  ): Promise<{ success: boolean }> {
    return apiRequest(
      `/api/workspaces/${id}${permanent ? "?permanent=true" : ""}`,
      { method: "DELETE" },
    );
  },

  uploadWorkspaceFile(
    workspaceId: string,
    fileId: string,
    payload: { mimeType: string; dataUrl: string },
  ): Promise<WorkspaceStoredFile> {
    return apiRequest(`/api/workspaces/${workspaceId}/files/${fileId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  getSharedWorkspace(token: string): Promise<SharedWorkspaceDetail> {
    return apiRequest(`/api/share/${token}`);
  },

  duplicateSharedWorkspace(token: string): Promise<WorkspaceSummary> {
    return apiRequest(`/api/share/${token}/duplicate`, { method: "POST" });
  },
};
