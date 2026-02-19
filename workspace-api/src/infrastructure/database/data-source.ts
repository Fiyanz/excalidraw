import "reflect-metadata";
import { DataSource } from "typeorm";

import { config } from "../../config";
import { Workspace } from "../../domain/entities/Workspace";
import { CreateWorkspacesTable1708300000000 } from "./migrations/1708300000000-CreateWorkspacesTable";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: config.database.host,
  port: config.database.port,
  database: config.database.name,
  username: config.database.user,
  password: config.database.password,
  entities: [Workspace],
  migrations: [CreateWorkspacesTable1708300000000],
  synchronize: false,
  logging: process.env.NODE_ENV !== "production",
});
