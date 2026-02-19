import type { Repository } from "typeorm";

import { Workspace } from "../../domain/entities/Workspace";
import type { IWorkspaceRepository } from "../../domain/repositories/IWorkspaceRepository";
import { AppDataSource } from "../database/data-source";

export class WorkspaceRepository implements IWorkspaceRepository {
  private readonly repository: Repository<Workspace>;

  constructor() {
    this.repository = AppDataSource.getRepository(Workspace);
  }

  async findAll(): Promise<Workspace[]> {
    return this.repository.find({
      order: { updatedAt: "DESC" },
      select: ["id", "name", "createdAt", "updatedAt"],
    });
  }

  async findById(id: string): Promise<Workspace | null> {
    return this.repository.findOneBy({ id });
  }

  async create(data: Partial<Workspace>): Promise<Workspace> {
    const workspace = this.repository.create(data);
    return this.repository.save(workspace);
  }

  async update(id: string, data: Partial<Workspace>): Promise<Workspace | null> {
    const workspace = await this.repository.findOneBy({ id });
    if (!workspace) {
      return null;
    }
    Object.assign(workspace, data);
    return this.repository.save(workspace);
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
