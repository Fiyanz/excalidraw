import "reflect-metadata";
import express from "express";
import cors from "cors";

import { config } from "./config";
import { AppDataSource } from "./infrastructure/database/data-source";
import { WorkspaceRepository } from "./infrastructure/repositories/WorkspaceRepository";
import { WorkspaceService } from "./application/services/WorkspaceService";
import { createWorkspaceRoutes } from "./presentation/routes/workspaceRoutes";
import { errorHandler } from "./presentation/middleware/errorHandler";

const bootstrap = async () => {
  // Initialize database connection and run migrations
  await AppDataSource.initialize();
  console.log("Database connected");

  await AppDataSource.runMigrations();
  console.log("Migrations executed");

  // Dependency injection
  const workspaceRepository = new WorkspaceRepository();
  const workspaceService = new WorkspaceService(workspaceRepository);

  // Express app setup
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "50mb" }));

  // Routes
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/workspaces", createWorkspaceRoutes(workspaceService));

  // Error handler (must be last)
  app.use(errorHandler);

  // Start server
  app.listen(config.port, () => {
    console.log(`Workspace API server running on port ${config.port}`);
  });
};

bootstrap().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
