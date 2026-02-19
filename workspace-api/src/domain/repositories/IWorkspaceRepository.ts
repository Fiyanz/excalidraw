import type { Workspace } from "../entities/Workspace";

export interface IWorkspaceRepository {
  findAll(): Promise<Workspace[]>;
  findById(id: string): Promise<Workspace | null>;
  create(workspace: Partial<Workspace>): Promise<Workspace>;
  update(id: string, data: Partial<Workspace>): Promise<Workspace | null>;
  delete(id: string): Promise<boolean>;
}
