import { and, asc, eq } from "drizzle-orm";

import { getDb } from "../db";
import { folders } from "../db/schema";
import { NotFoundError, ValidationError } from "../errors/AppError";

import type { Database } from "../db";

export interface CreateFolderInput {
  name: string;
  parentId?: string | null;
  color?: string | null;
}

export interface UpdateFolderInput {
  name?: string;
  parentId?: string | null;
  color?: string | null;
  sortOrder?: number;
}

async function assertFolderOwnedByUser(
  db: Database,
  userId: string,
  folderId: string,
) {
  const [folder] = await db
    .select()
    .from(folders)
    .where(and(eq(folders.id, folderId), eq(folders.userId, userId)))
    .limit(1);

  if (!folder) {
    throw new NotFoundError("Folder");
  }

  return folder;
}

async function assertNoParentCycle(
  db: Database,
  userId: string,
  folderId: string,
  candidateParentId: string,
): Promise<void> {
  if (candidateParentId === folderId) {
    throw new ValidationError("A folder cannot be its own parent");
  }

  const userFolders = await db
    .select({ id: folders.id, parentId: folders.parentId })
    .from(folders)
    .where(eq(folders.userId, userId));

  const parentMap = new Map(userFolders.map((f) => [f.id, f.parentId]));
  if (!parentMap.has(candidateParentId)) {
    throw new NotFoundError("Parent folder");
  }

  let cursor: string | null | undefined = candidateParentId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === folderId) {
      throw new ValidationError("Moving folder here would create a cycle");
    }
    if (visited.has(cursor)) {
      break;
    }
    visited.add(cursor);
    cursor = parentMap.get(cursor);
  }
}

export async function listFolders(userId: string, db: Database = getDb()) {
  return db
    .select()
    .from(folders)
    .where(eq(folders.userId, userId))
    .orderBy(asc(folders.sortOrder), asc(folders.name));
}

export async function createFolder(
  userId: string,
  input: CreateFolderInput,
  db: Database = getDb(),
) {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new ValidationError("Folder name is required");
  }

  if (input.parentId) {
    await assertFolderOwnedByUser(db, userId, input.parentId);
  }

  const [created] = await db
    .insert(folders)
    .values({
      userId,
      name: trimmedName,
      parentId: input.parentId ?? null,
      color: input.color ?? null,
    })
    .returning();

  return created;
}

export async function updateFolder(
  userId: string,
  folderId: string,
  input: UpdateFolderInput,
  db: Database = getDb(),
) {
  await assertFolderOwnedByUser(db, userId, folderId);

  const patch: Partial<typeof folders.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) {
    const trimmed = input.name.trim();
    if (!trimmed) {
      throw new ValidationError("Folder name cannot be empty");
    }
    patch.name = trimmed;
  }

  if (input.parentId !== undefined) {
    if (input.parentId !== null) {
      await assertNoParentCycle(db, userId, folderId, input.parentId);
    }
    patch.parentId = input.parentId;
  }

  if (input.color !== undefined) {
    patch.color = input.color;
  }

  if (input.sortOrder !== undefined) {
    patch.sortOrder = input.sortOrder;
  }

  const [updated] = await db
    .update(folders)
    .set(patch)
    .where(and(eq(folders.id, folderId), eq(folders.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundError("Folder");
  }

  return updated;
}

export async function deleteFolder(
  userId: string,
  folderId: string,
  db: Database = getDb(),
): Promise<void> {
  const deleted = await db
    .delete(folders)
    .where(and(eq(folders.id, folderId), eq(folders.userId, userId)))
    .returning({ id: folders.id });

  if (deleted.length === 0) {
    throw new NotFoundError("Folder");
  }
}
