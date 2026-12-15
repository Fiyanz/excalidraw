import crypto from "node:crypto";

import { and, asc, desc, eq, ilike, isNotNull, isNull } from "drizzle-orm";

import { getDb } from "../db";
import { folders, workspaceFiles, workspaces } from "../db/schema";
import { NotFoundError, ValidationError } from "../errors/AppError";

import { listWorkspaceFiles } from "./fileStorageService";
import { maybeCreateAutoSnapshot } from "./versionService";

import type { Database } from "../db";
import type { WorkspaceScenePayload } from "../db/schema";

export interface ListWorkspacesFilter {
  folderId?: string | null;
  query?: string;
  sort?: "updatedAt" | "name";
  trash?: boolean;
}

export interface CreateWorkspaceInput {
  name: string;
  folderId?: string | null;
  sceneData?: WorkspaceScenePayload;
  presentationOrder?: string[];
  thumbnail?: string | null;
}

export interface SaveWorkspaceInput {
  name?: string;
  sceneData: WorkspaceScenePayload;
  presentationOrder?: string[];
  thumbnail?: string | null;
}

export interface UpdateWorkspaceMetaInput {
  name?: string;
  folderId?: string | null;
  isPublic?: boolean;
  regenerateShareToken?: boolean;
  restore?: boolean;
}

const WORKSPACE_METADATA_COLUMNS = {
  id: workspaces.id,
  userId: workspaces.userId,
  folderId: workspaces.folderId,
  name: workspaces.name,
  presentationOrder: workspaces.presentationOrder,
  thumbnail: workspaces.thumbnail,
  elementCount: workspaces.elementCount,
  shareToken: workspaces.shareToken,
  isPublic: workspaces.isPublic,
  lastSavedAt: workspaces.lastSavedAt,
  deletedAt: workspaces.deletedAt,
  createdAt: workspaces.createdAt,
  updatedAt: workspaces.updatedAt,
};

function generateShareToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

function countNonDeletedElements(elements: unknown[]): number {
  return elements.filter(
    (el) =>
      typeof el === "object" &&
      el !== null &&
      (el as { isDeleted?: boolean }).isDeleted !== true,
  ).length;
}

async function assertFolderAccessible(
  db: Database,
  userId: string,
  folderId: string,
): Promise<void> {
  const [folder] = await db
    .select({ id: folders.id })
    .from(folders)
    .where(and(eq(folders.id, folderId), eq(folders.userId, userId)))
    .limit(1);

  if (!folder) {
    throw new NotFoundError("Folder");
  }
}

export async function assertWorkspaceOwner(
  userId: string,
  workspaceId: string,
  db: Database = getDb(),
) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)))
    .limit(1);

  if (!workspace) {
    throw new NotFoundError("Workspace");
  }

  return workspace;
}

export async function listWorkspaces(
  userId: string,
  filter: ListWorkspacesFilter = {},
  db: Database = getDb(),
) {
  const conditions = [eq(workspaces.userId, userId)];

  if (filter.trash) {
    conditions.push(isNotNull(workspaces.deletedAt));
  } else {
    conditions.push(isNull(workspaces.deletedAt));
  }

  if (filter.folderId === "uncategorized") {
    conditions.push(isNull(workspaces.folderId));
  } else if (filter.folderId) {
    conditions.push(eq(workspaces.folderId, filter.folderId));
  }

  if (filter.query?.trim()) {
    conditions.push(ilike(workspaces.name, `%${filter.query.trim()}%`));
  }

  const orderBy =
    filter.sort === "name"
      ? [asc(workspaces.name)]
      : [desc(workspaces.updatedAt)];

  return db
    .select(WORKSPACE_METADATA_COLUMNS)
    .from(workspaces)
    .where(and(...conditions))
    .orderBy(...orderBy);
}

export async function createWorkspace(
  userId: string,
  input: CreateWorkspaceInput,
  db: Database = getDb(),
) {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new ValidationError("Workspace name is required");
  }

  if (input.folderId) {
    await assertFolderAccessible(db, userId, input.folderId);
  }

  const sceneData = input.sceneData ?? { elements: [], appState: {} };
  const elementCount = countNonDeletedElements(sceneData.elements);

  const [created] = await db
    .insert(workspaces)
    .values({
      userId,
      folderId: input.folderId ?? null,
      name: trimmedName,
      sceneData,
      presentationOrder: input.presentationOrder ?? [],
      thumbnail: input.thumbnail ?? null,
      elementCount,
    })
    .returning(WORKSPACE_METADATA_COLUMNS);

  return created;
}

export async function getWorkspaceWithFiles(
  userId: string,
  workspaceId: string,
  db: Database = getDb(),
) {
  const workspace = await assertWorkspaceOwner(userId, workspaceId, db);
  const files = await listWorkspaceFiles(workspaceId, db);

  return {
    id: workspace.id,
    folderId: workspace.folderId,
    name: workspace.name,
    presentationOrder: workspace.presentationOrder,
    thumbnail: workspace.thumbnail,
    elementCount: workspace.elementCount,
    shareToken: workspace.shareToken,
    isPublic: workspace.isPublic,
    lastSavedAt: workspace.lastSavedAt,
    deletedAt: workspace.deletedAt,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
    scene: workspace.sceneData,
    files,
  };
}

export async function saveWorkspace(
  userId: string,
  workspaceId: string,
  input: SaveWorkspaceInput,
  db: Database = getDb(),
) {
  const existing = await assertWorkspaceOwner(userId, workspaceId, db);
  if (existing.deletedAt) {
    throw new ValidationError("Cannot save a workspace that is in Trash");
  }

  const now = new Date();
  const elementCount = countNonDeletedElements(input.sceneData.elements);
  const nextName = input.name?.trim() || existing.name;

  const [updated] = await db
    .update(workspaces)
    .set({
      name: nextName,
      sceneData: input.sceneData,
      ...(input.presentationOrder !== undefined
        ? { presentationOrder: input.presentationOrder }
        : {}),
      ...(input.thumbnail !== undefined ? { thumbnail: input.thumbnail } : {}),
      elementCount,
      lastSavedAt: now,
      updatedAt: now,
    })
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)))
    .returning(WORKSPACE_METADATA_COLUMNS);

  await maybeCreateAutoSnapshot(
    {
      workspaceId,
      userId,
      isAuto: true,
      sceneData: input.sceneData,
      thumbnail: input.thumbnail ?? existing.thumbnail,
      elementCount,
    },
    db,
  );

  return updated;
}

export async function updateWorkspaceMeta(
  userId: string,
  workspaceId: string,
  patch: UpdateWorkspaceMetaInput,
  db: Database = getDb(),
) {
  const existing = await assertWorkspaceOwner(userId, workspaceId, db);
  const updateSet: Partial<typeof workspaces.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (patch.name !== undefined) {
    const trimmed = patch.name.trim();
    if (!trimmed) {
      throw new ValidationError("Workspace name cannot be empty");
    }
    updateSet.name = trimmed;
  }

  if (patch.folderId !== undefined) {
    if (patch.folderId !== null) {
      await assertFolderAccessible(db, userId, patch.folderId);
    }
    updateSet.folderId = patch.folderId;
  }

  if (patch.restore) {
    updateSet.deletedAt = null;
  }

  if (patch.isPublic !== undefined) {
    updateSet.isPublic = patch.isPublic;
    if (patch.isPublic && !existing.shareToken) {
      updateSet.shareToken = generateShareToken();
    }
  }

  if (patch.regenerateShareToken) {
    updateSet.shareToken = generateShareToken();
  }

  const [updated] = await db
    .update(workspaces)
    .set(updateSet)
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)))
    .returning(WORKSPACE_METADATA_COLUMNS);

  return updated;
}

export async function deleteWorkspace(
  userId: string,
  workspaceId: string,
  options: { permanent?: boolean } = {},
  db: Database = getDb(),
): Promise<void> {
  await assertWorkspaceOwner(userId, workspaceId, db);

  if (options.permanent) {
    await db
      .delete(workspaces)
      .where(
        and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)),
      );
    return;
  }

  await db
    .update(workspaces)
    .set({ deletedAt: new Date(), updatedAt: new Date(), isPublic: false })
    .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)));
}

export async function getSharedWorkspaceByToken(
  token: string,
  db: Database = getDb(),
) {
  const [workspace] = await db
    .select()
    .from(workspaces)
    .where(
      and(
        eq(workspaces.shareToken, token),
        eq(workspaces.isPublic, true),
        isNull(workspaces.deletedAt),
      ),
    )
    .limit(1);

  if (!workspace) {
    throw new NotFoundError("Shared workspace");
  }

  const files = await listWorkspaceFiles(workspace.id, db);

  return {
    id: workspace.id,
    name: workspace.name,
    presentationOrder: workspace.presentationOrder,
    updatedAt: workspace.updatedAt,
    scene: workspace.sceneData,
    files,
  };
}

export async function duplicateSharedWorkspace(
  userId: string,
  token: string,
  db: Database = getDb(),
) {
  const shared = await getSharedWorkspaceByToken(token, db);

  return db.transaction(async (tx) => {
    const [copied] = await tx
      .insert(workspaces)
      .values({
        userId,
        name: `${shared.name} (Copy)`,
        sceneData: shared.scene,
        presentationOrder: shared.presentationOrder,
        elementCount: countNonDeletedElements(shared.scene.elements),
      })
      .returning(WORKSPACE_METADATA_COLUMNS);

    if (shared.files.length > 0) {
      await tx.insert(workspaceFiles).values(
        shared.files.map((file) => ({
          workspaceId: copied.id,
          id: file.id,
          mimeType: file.mimeType,
          dataUrl: file.dataUrl,
          blobUrl: file.blobUrl,
          sizeBytes: file.sizeBytes,
        })),
      );
    }

    return copied;
  });
}
