import { Hono } from "hono";
import { z } from "zod";

import { requireAuth } from "../middleware/requireAuth";
import {
  createComment,
  deleteComment,
  listComments,
  updateComment,
} from "../services/commentService";

import type { CommentStatusFilter } from "../services/commentService";
import type { AppEnv } from "../types";

const createCommentSchema = z.object({
  body: z.string().trim().min(1).max(4000),
  parentId: z.string().uuid().optional(),
  sceneX: z.number().finite().optional(),
  sceneY: z.number().finite().optional(),
  elementId: z.string().max(120).nullable().optional(),
});

const updateCommentSchema = z.object({
  body: z.string().trim().min(1).max(4000).optional(),
  resolved: z.boolean().optional(),
});

export function createCommentRoutes(): Hono<AppEnv> {
  const router = new Hono<AppEnv>();
  router.use("*", requireAuth);

  router.get("/:id/comments", async (c) => {
    const user = c.get("user");
    const rawStatus = c.req.query("status");
    const status: CommentStatusFilter =
      rawStatus === "open" || rawStatus === "resolved" ? rawStatus : "all";

    const threads = await listComments(user.id, c.req.param("id"), status);
    return c.json(threads);
  });

  router.post("/:id/comments", async (c) => {
    const user = c.get("user");
    const body = createCommentSchema.parse(await c.req.json());
    const created = await createComment(user.id, c.req.param("id"), {
      authorId: user.id,
      authorName: user.name || user.email,
      body: body.body,
      parentId: body.parentId,
      sceneX: body.sceneX,
      sceneY: body.sceneY,
      elementId: body.elementId,
    });
    return c.json(created, 201);
  });

  router.patch("/:id/comments/:commentId", async (c) => {
    const user = c.get("user");
    const body = updateCommentSchema.parse(await c.req.json());
    const updated = await updateComment(
      user.id,
      c.req.param("id"),
      c.req.param("commentId"),
      body,
    );
    return c.json(updated);
  });

  router.delete("/:id/comments/:commentId", async (c) => {
    const user = c.get("user");
    await deleteComment(user.id, c.req.param("id"), c.req.param("commentId"));
    return c.json({ success: true });
  });

  return router;
}
