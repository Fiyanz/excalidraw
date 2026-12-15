import { Hono } from "hono";
import { z } from "zod";

import { requireAuth } from "../middleware/requireAuth";
import {
  createNamedVersion,
  deleteVersion,
  getVersionScene,
  listVersions,
  restoreVersion,
} from "../services/versionService";

import type { AppEnv } from "../types";

const createVersionSchema = z.object({
  label: z.string().trim().min(1).max(160),
  elements: z.array(z.unknown()),
  appState: z.record(z.string(), z.unknown()),
  thumbnail: z.string().max(400_000).nullable().optional(),
});

function countNonDeletedElements(elements: unknown[]): number {
  return elements.filter(
    (el) =>
      typeof el === "object" &&
      el !== null &&
      (el as { isDeleted?: boolean }).isDeleted !== true,
  ).length;
}

export function createVersionRoutes(): Hono<AppEnv> {
  const router = new Hono<AppEnv>();
  router.use("*", requireAuth);

  router.get("/:id/versions", async (c) => {
    const user = c.get("user");
    const versions = await listVersions(user.id, c.req.param("id"));
    return c.json(versions);
  });

  router.post("/:id/versions", async (c) => {
    const user = c.get("user");
    const body = createVersionSchema.parse(await c.req.json());
    const created = await createNamedVersion(user.id, c.req.param("id"), {
      label: body.label,
      sceneData: {
        elements: body.elements,
        appState: body.appState,
      },
      thumbnail: body.thumbnail,
      elementCount: countNonDeletedElements(body.elements),
    });
    return c.json(created, 201);
  });

  router.get("/:id/versions/:versionId", async (c) => {
    const user = c.get("user");
    const version = await getVersionScene(
      user.id,
      c.req.param("id"),
      c.req.param("versionId"),
    );
    return c.json(version);
  });

  router.post("/:id/versions/:versionId/restore", async (c) => {
    const user = c.get("user");
    const restored = await restoreVersion(
      user.id,
      c.req.param("id"),
      c.req.param("versionId"),
    );
    return c.json(restored);
  });

  router.delete("/:id/versions/:versionId", async (c) => {
    const user = c.get("user");
    await deleteVersion(user.id, c.req.param("id"), c.req.param("versionId"));
    return c.json({ success: true });
  });

  return router;
}
