import { v4 as uuidv4 } from "uuid";

import type { Workspace } from "../../domain/entities/Workspace";
import type { IWorkspaceRepository } from "../../domain/repositories/IWorkspaceRepository";

export class WorkspaceService {
  constructor(private readonly workspaceRepository: IWorkspaceRepository) {}

  async getAllWorkspaces(): Promise<Workspace[]> {
    return this.workspaceRepository.findAll();
  }

  async getWorkspace(id: string): Promise<Workspace | null> {
    return this.workspaceRepository.findById(id);
  }

  async createWorkspace(name: string): Promise<Workspace> {
    return this.workspaceRepository.create({
      id: uuidv4(),
      name: name.trim(),
      sceneData: {
        elements: [],
        appState: {},
        files: {},
      },
    });
  }

  async saveWorkspace(
    id: string,
    data: {
      name?: string;
      elements?: unknown[];
      appState?: Record<string, unknown>;
      files?: Record<string, unknown>;
    },
  ): Promise<Workspace | null> {
    const workspace = await this.workspaceRepository.findById(id);
    if (!workspace) {
      return null;
    }

    const updateData: Partial<Workspace> = {};

    if (data.name) {
      updateData.name = data.name.trim();
    }

    if (data.elements !== undefined || data.appState !== undefined) {
      updateData.sceneData = {
        elements: data.elements || workspace.sceneData?.elements || [],
        appState: data.appState || workspace.sceneData?.appState || {},
        files: data.files || workspace.sceneData?.files || {},
      };
    }

    return this.workspaceRepository.update(id, updateData);
  }

  async renameWorkspace(
    id: string,
    name: string,
  ): Promise<Workspace | null> {
    const workspace = await this.workspaceRepository.findById(id);
    if (!workspace) {
      return null;
    }
    return this.workspaceRepository.update(id, { name: name.trim() });
  }

  async deleteWorkspace(id: string): Promise<boolean> {
    const workspace = await this.workspaceRepository.findById(id);
    if (!workspace) {
      return false;
    }
    return this.workspaceRepository.delete(id);
  }
}
