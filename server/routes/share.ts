import { Hono } from "hono";

import { requireAuth } from "../middleware/requireAuth";
import {
  duplicateSharedWorkspace,
  getSharedWorkspaceByToken,
} from "../services/workspaceService";

import type { AppEnv } from "../types";

export function createShareRoutes(): Hono<AppEnv> {
  const router = new Hono<AppEnv>();

  router.get("/:token", async (c) => {
    const shared = await getSharedWorkspaceByToken(c.req.param("token"));
    return c.json(shared);
  });

  router.post("/:token/duplicate", requireAuth, async (c) => {
    const user = c.get("user");
    const duplicated = await duplicateSharedWorkspace(
      user.id,
      c.req.param("token"),
    );
    return c.json(duplicated, 201);
  });

  return router;
}
