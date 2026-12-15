import { Hono } from "hono";
import { z } from "zod";

import { requireAuth } from "../middleware/requireAuth";
import {
  createFolder,
  deleteFolder,
  listFolders,
  updateFolder,
} from "../services/folderService";

import type { AppEnv } from "../types";

const createFolderSchema = z.object({
  name: z.string().trim().min(1).max(120),
  parentId: z.string().uuid().nullable().optional(),
  color: z.string().max(32).nullable().optional(),
});

const updateFolderSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  parentId: z.string().uuid().nullable().optional(),
  color: z.string().max(32).nullable().optional(),
  sortOrder: z.number().int().optional(),
});

export function createFolderRoutes(): Hono<AppEnv> {
  const router = new Hono<AppEnv>();
  router.use("*", requireAuth);

  router.get("/", async (c) => {
    const user = c.get("user");
    const items = await listFolders(user.id);
    return c.json(items);
  });

  router.post("/", async (c) => {
    const user = c.get("user");
    const body = createFolderSchema.parse(await c.req.json());
    const created = await createFolder(user.id, body);
    return c.json(created, 201);
  });

  router.patch("/:id", async (c) => {
    const user = c.get("user");
    const body = updateFolderSchema.parse(await c.req.json());
    const updated = await updateFolder(user.id, c.req.param("id"), body);
    return c.json(updated);
  });

  router.delete("/:id", async (c) => {
    const user = c.get("user");
    await deleteFolder(user.id, c.req.param("id"));
    return c.json({ success: true });
  });

  return router;
}
