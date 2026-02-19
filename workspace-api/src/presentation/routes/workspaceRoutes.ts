import { Router } from "express";

import type { WorkspaceService } from "../../application/services/WorkspaceService";

export const createWorkspaceRoutes = (
  workspaceService: WorkspaceService,
): Router => {
  const router = Router();

  // List all workspaces (metadata only, no scene data)
  router.get("/", async (_req, res, next) => {
    try {
      const workspaces = await workspaceService.getAllWorkspaces();
      res.json(workspaces);
    } catch (error) {
      next(error);
    }
  });

  // Create new workspace
  router.post("/", async (req, res, next) => {
    try {
      const { name } = req.body;
      if (!name || !name.trim()) {
        res.status(400).json({ error: "Workspace name is required" });
        return;
      }
      const workspace = await workspaceService.createWorkspace(name);
      res.status(201).json(workspace);
    } catch (error) {
      next(error);
    }
  });

  // Get workspace with scene data
  router.get("/:id", async (req, res, next) => {
    try {
      const workspace = await workspaceService.getWorkspace(req.params.id);
      if (!workspace) {
        res.status(404).json({ error: "Workspace not found" });
        return;
      }
      res.json({
        id: workspace.id,
        name: workspace.name,
        createdAt: workspace.createdAt,
        updatedAt: workspace.updatedAt,
        scene: workspace.sceneData,
      });
    } catch (error) {
      next(error);
    }
  });

  // Save/update workspace scene
  router.put("/:id", async (req, res, next) => {
    try {
      const { name, elements, appState, files } = req.body;
      const workspace = await workspaceService.saveWorkspace(req.params.id, {
        name,
        elements,
        appState,
        files,
      });
      if (!workspace) {
        res.status(404).json({ error: "Workspace not found" });
        return;
      }
      res.json(workspace);
    } catch (error) {
      next(error);
    }
  });

  // Rename workspace
  router.patch("/:id", async (req, res, next) => {
    try {
      const { name } = req.body;
      if (!name || !name.trim()) {
        res.status(400).json({ error: "Workspace name is required" });
        return;
      }
      const workspace = await workspaceService.renameWorkspace(
        req.params.id,
        name,
      );
      if (!workspace) {
        res.status(404).json({ error: "Workspace not found" });
        return;
      }
      res.json(workspace);
    } catch (error) {
      next(error);
    }
  });

  // Delete workspace
  router.delete("/:id", async (req, res, next) => {
    try {
      const deleted = await workspaceService.deleteWorkspace(req.params.id);
      if (!deleted) {
        res.status(404).json({ error: "Workspace not found" });
        return;
      }
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  });

  return router;
};
