const API_BASE = "/api";

export interface Workspace {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceWithScene extends Workspace {
  scene: {
    elements: any[];
    appState: Record<string, any>;
    files?: Record<string, any>;
  };
}

export const workspaceApi = {
  async listWorkspaces(): Promise<Workspace[]> {
    const res = await fetch(`${API_BASE}/workspaces`);
    if (!res.ok) {
      throw new Error("Failed to list workspaces");
    }
    return res.json();
  },

  async createWorkspace(name: string): Promise<Workspace> {
    const res = await fetch(`${API_BASE}/workspaces`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      throw new Error("Failed to create workspace");
    }
    return res.json();
  },

  async loadWorkspace(id: string): Promise<WorkspaceWithScene> {
    const res = await fetch(`${API_BASE}/workspaces/${id}`);
    if (!res.ok) {
      throw new Error("Failed to load workspace");
    }
    return res.json();
  },

  async saveWorkspace(
    id: string,
    data: {
      name?: string;
      elements: any[];
      appState: Record<string, any>;
      files?: Record<string, any>;
    },
  ): Promise<Workspace> {
    const res = await fetch(`${API_BASE}/workspaces/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      throw new Error("Failed to save workspace");
    }
    return res.json();
  },

  async renameWorkspace(id: string, name: string): Promise<Workspace> {
    const res = await fetch(`${API_BASE}/workspaces/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      throw new Error("Failed to rename workspace");
    }
    return res.json();
  },

  async deleteWorkspace(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/workspaces/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      throw new Error("Failed to delete workspace");
    }
  },
};
