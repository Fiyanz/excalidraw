import { Hono } from "hono";
import { z } from "zod";

import { requireAuth } from "../middleware/requireAuth";
import {
  getWorkspaceFile,
  saveWorkspaceFile,
} from "../services/fileStorageService";
import {
  assertWorkspaceOwner,
  createWorkspace,
  deleteWorkspace,
  getWorkspaceWithFiles,
  listWorkspaces,
  saveWorkspace,
  updateWorkspaceMeta,
} from "../services/workspaceService";

import type { AppEnv } from "../types";

const scenePayloadSchema = z.object({
  elements: z.array(z.unknown()),
  appState: z.record(z.string(), z.unknown()),
});

const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(200),
  folderId: z.string().uuid().nullable().optional(),
  sceneData: scenePayloadSchema.optional(),
  presentationOrder: z.array(z.string()).optional(),
  thumbnail: z.string().max(400_000).nullable().optional(),
});

const saveWorkspaceSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  elements: z.array(z.unknown()),
  appState: z.record(z.string(), z.unknown()),
  presentationOrder: z.array(z.string()).optional(),
  thumbnail: z.string().max(400_000).nullable().optional(),
});

const updateMetaSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  folderId: z.string().uuid().nullable().optional(),
  isPublic: z.boolean().optional(),
  regenerateShareToken: z.boolean().optional(),
  restore: z.boolean().optional(),
});

const uploadFileSchema = z.object({
  mimeType: z.string().min(1).max(120),
  dataUrl: z.string().min(1),
});

export function createWorkspaceRoutes(): Hono<AppEnv> {
  const router = new Hono<AppEnv>();
  router.use("*", requireAuth);

  router.get("/", async (c) => {
    const user = c.get("user");
    const folderId = c.req.query("folderId") || undefined;
    const query = c.req.query("q") || undefined;
    const sortParam = c.req.query("sort");
    const sort = sortParam === "name" ? "name" : "updatedAt";
    const trash = c.req.query("trash") === "true";

    const items = await listWorkspaces(user.id, {
      folderId,
      query,
      sort,
      trash,
    });
    return c.json(items);
  });

  router.post("/", async (c) => {
    const user = c.get("user");
    const body = createWorkspaceSchema.parse(await c.req.json());
    const created = await createWorkspace(user.id, body);
    return c.json(created, 201);
  });

  router.get("/:id", async (c) => {
    const user = c.get("user");
    const workspace = await getWorkspaceWithFiles(user.id, c.req.param("id"));
    return c.json(workspace);
  });

  router.put("/:id", async (c) => {
    const user = c.get("user");
    const body = saveWorkspaceSchema.parse(await c.req.json());
    const updated = await saveWorkspace(user.id, c.req.param("id"), {
      name: body.name,
      sceneData: {
        elements: body.elements,
        appState: body.appState,
      },
      presentationOrder: body.presentationOrder,
      thumbnail: body.thumbnail,
    });
    return c.json(updated);
  });

  router.patch("/:id", async (c) => {
    const user = c.get("user");
    const body = updateMetaSchema.parse(await c.req.json());
    const updated = await updateWorkspaceMeta(user.id, c.req.param("id"), body);
    return c.json(updated);
  });

  router.delete("/:id", async (c) => {
    const user = c.get("user");
    const permanent = c.req.query("permanent") === "true";
    await deleteWorkspace(user.id, c.req.param("id"), { permanent });
    return c.json({ success: true });
  });

  router.put("/:id/files/:fileId", async (c) => {
    const user = c.get("user");
    const workspaceId = c.req.param("id");
    const fileId = c.req.param("fileId");
    await assertWorkspaceOwner(user.id, workspaceId);

    const body = uploadFileSchema.parse(await c.req.json());
    const saved = await saveWorkspaceFile({
      workspaceId,
      fileId,
      mimeType: body.mimeType,
      dataUrl: body.dataUrl,
    });
    return c.json(saved);
  });

  router.get("/:id/files/:fileId", async (c) => {
    const user = c.get("user");
    const workspaceId = c.req.param("id");
    const fileId = c.req.param("fileId");
    await assertWorkspaceOwner(user.id, workspaceId);

    const file = await getWorkspaceFile(workspaceId, fileId);
    return c.json(file);
  });

  return router;
}
