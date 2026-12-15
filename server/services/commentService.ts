import { and, asc, eq } from "drizzle-orm";

import { getDb } from "../db";
import { comments, workspaces } from "../db/schema";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../errors/AppError";

import type { Database } from "../db";

export type CommentStatusFilter = "open" | "resolved" | "all";

export interface CommentReplyDTO {
  id: string;
  workspaceId: string;
  authorId: string | null;
  authorName: string;
  parentId: string;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CommentThreadDTO {
  id: string;
  workspaceId: string;
  authorId: string | null;
  authorName: string;
  sceneX: number;
  sceneY: number;
  elementId: string | null;
  body: string;
  resolved: boolean;
  resolvedAt: Date | null;
  resolvedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
  replies: CommentReplyDTO[];
}

export interface CreateCommentInput {
  authorId: string;
  authorName: string;
  body: string;
  parentId?: string;
  sceneX?: number;
  sceneY?: number;
  elementId?: string | null;
}

export interface UpdateCommentInput {
  body?: string;
  resolved?: boolean;
}

async function assertWorkspaceOwned(
  db: Database,
  userId: string,
  workspaceId: string,
) {
  const [workspace] = await db
    .select({ id: workspaces.id, userId: workspaces.userId })
    .from(workspaces)
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)))
    .limit(1);

  if (!workspace) {
    throw new NotFoundError("Workspace");
  }

  return workspace;
}

export function buildCommentThreads(
  rows: typeof comments.$inferSelect[],
  status: CommentStatusFilter,
): CommentThreadDTO[] {
  const repliesByParent = new Map<string, CommentReplyDTO[]>();
  const roots: typeof comments.$inferSelect[] = [];

  for (const row of rows) {
    if (row.parentId) {
      const list = repliesByParent.get(row.parentId) ?? [];
      list.push({
        id: row.id,
        workspaceId: row.workspaceId,
        authorId: row.authorId,
        authorName: row.authorName,
        parentId: row.parentId,
        body: row.body,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      });
      repliesByParent.set(row.parentId, list);
    } else {
      roots.push(row);
    }
  }

  return roots
    .filter((root) => {
      if (status === "open") {
        return !root.resolved;
      }
      if (status === "resolved") {
        return root.resolved;
      }
      return true;
    })
    .map((root) => ({
      id: root.id,
      workspaceId: root.workspaceId,
      authorId: root.authorId,
      authorName: root.authorName,
      sceneX: root.sceneX ?? 0,
      sceneY: root.sceneY ?? 0,
      elementId: root.elementId,
      body: root.body,
      resolved: root.resolved,
      resolvedAt: root.resolvedAt,
      resolvedBy: root.resolvedBy,
      createdAt: root.createdAt,
      updatedAt: root.updatedAt,
      replies: repliesByParent.get(root.id) ?? [],
    }));
}

export async function listComments(
  userId: string,
  workspaceId: string,
  status: CommentStatusFilter = "all",
  db: Database = getDb(),
): Promise<CommentThreadDTO[]> {
  await assertWorkspaceOwned(db, userId, workspaceId);

  const rows = await db
    .select()
    .from(comments)
    .where(eq(comments.workspaceId, workspaceId))
    .orderBy(asc(comments.createdAt));

  return buildCommentThreads(rows, status);
}

export async function createComment(
  userId: string,
  workspaceId: string,
  input: CreateCommentInput,
  db: Database = getDb(),
) {
  await assertWorkspaceOwned(db, userId, workspaceId);

  const trimmedBody = input.body.trim();
  if (!trimmedBody) {
    throw new ValidationError("Comment body cannot be empty");
  }

  if (input.parentId) {
    const [parent] = await db
      .select({ id: comments.id, parentId: comments.parentId })
      .from(comments)
      .where(
        and(
          eq(comments.id, input.parentId),
          eq(comments.workspaceId, workspaceId),
        ),
      )
      .limit(1);

    if (!parent) {
      throw new NotFoundError("Parent comment");
    }
    if (parent.parentId) {
      throw new ValidationError(
        "Nested replies beyond one level are not allowed",
      );
    }
  } else if (
    typeof input.sceneX !== "number" ||
    typeof input.sceneY !== "number"
  ) {
    throw new ValidationError("Root comments require sceneX and sceneY");
  }

  const [created] = await db
    .insert(comments)
    .values({
      workspaceId,
      authorId: input.authorId,
      authorName: input.authorName,
      parentId: input.parentId ?? null,
      sceneX: input.parentId ? null : input.sceneX,
      sceneY: input.parentId ? null : input.sceneY,
      elementId: input.parentId ? null : input.elementId ?? null,
      body: trimmedBody,
    })
    .returning();

  return created;
}

export async function updateComment(
  userId: string,
  workspaceId: string,
  commentId: string,
  patch: UpdateCommentInput,
  db: Database = getDb(),
) {
  const workspace = await assertWorkspaceOwned(db, userId, workspaceId);

  const [existing] = await db
    .select()
    .from(comments)
    .where(
      and(eq(comments.id, commentId), eq(comments.workspaceId, workspaceId)),
    )
    .limit(1);

  if (!existing) {
    throw new NotFoundError("Comment");
  }

  const updateSet: Partial<typeof comments.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (patch.body !== undefined) {
    if (existing.authorId && existing.authorId !== userId) {
      throw new ForbiddenError("Only the author can edit this comment");
    }
    const trimmed = patch.body.trim();
    if (!trimmed) {
      throw new ValidationError("Comment body cannot be empty");
    }
    updateSet.body = trimmed;
  }

  if (patch.resolved !== undefined) {
    const canResolve =
      workspace.userId === userId || existing.authorId === userId;
    if (!canResolve) {
      throw new ForbiddenError("Not allowed to resolve this thread");
    }
    updateSet.resolved = patch.resolved;
    updateSet.resolvedAt = patch.resolved ? new Date() : null;
    updateSet.resolvedBy = patch.resolved ? userId : null;
  }

  const [updated] = await db
    .update(comments)
    .set(updateSet)
    .where(
      and(eq(comments.id, commentId), eq(comments.workspaceId, workspaceId)),
    )
    .returning();

  return updated;
}

export async function deleteComment(
  userId: string,
  workspaceId: string,
  commentId: string,
  db: Database = getDb(),
): Promise<void> {
  const workspace = await assertWorkspaceOwned(db, userId, workspaceId);

  const [existing] = await db
    .select()
    .from(comments)
    .where(
      and(eq(comments.id, commentId), eq(comments.workspaceId, workspaceId)),
    )
    .limit(1);

  if (!existing) {
    throw new NotFoundError("Comment");
  }

  if (workspace.userId !== userId && existing.authorId !== userId) {
    throw new ForbiddenError("Not allowed to delete this comment");
  }

  await db
    .delete(comments)
    .where(
      and(eq(comments.id, commentId), eq(comments.workspaceId, workspaceId)),
    );
}
