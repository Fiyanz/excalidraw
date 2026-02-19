import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("workspaces")
export class Workspace {
  @PrimaryColumn("uuid")
  id: string;

  @Column({ type: "varchar", length: 255 })
  name: string;

  @Column({ type: "jsonb", default: '{"elements":[],"appState":{},"files":{}}' })
  sceneData: {
    elements: unknown[];
    appState: Record<string, unknown>;
    files?: Record<string, unknown>;
  };

  @CreateDateColumn({ name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at" })
  updatedAt: Date;
}
