import { and, desc, eq, inArray, sql } from "drizzle-orm";

import { getDb } from "../db";
import { workspaceVersions, workspaces } from "../db/schema";
import { NotFoundError, ValidationError } from "../errors/AppError";

import type { Database, DbExecutor } from "../db";
import type { WorkspaceScenePayload } from "../db/schema";

const AUTO_SNAPSHOT_INTERVAL_MS = 10 * 60 * 1000;
const MAX_AUTO_SNAPSHOTS_PER_WORKSPACE = 30;

export interface CreateVersionInput {
  workspaceId: string;
  userId: string;
  label?: string | null;
  isAuto: boolean;
  sceneData: WorkspaceScenePayload;
  thumbnail?: string | null;
  elementCount: number;
}

async function assertWorkspaceOwned(
  db: DbExecutor,
  userId: string,
  workspaceId: string,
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

async function getNextVersionNumber(
  db: DbExecutor,
  workspaceId: string,
): Promise<number> {
  const [row] = await db
    .select({
      maxVersion: sql<number>`COALESCE(MAX(${workspaceVersions.versionNumber}), 0)`,
    })
    .from(workspaceVersions)
    .where(eq(workspaceVersions.workspaceId, workspaceId));

  return Number(row?.maxVersion ?? 0) + 1;
}

async function pruneOldAutoSnapshots(
  db: Database,
  workspaceId: string,
): Promise<void> {
  const autoSnapshots = await db
    .select({ id: workspaceVersions.id })
    .from(workspaceVersions)
    .where(
      and(
        eq(workspaceVersions.workspaceId, workspaceId),
        eq(workspaceVersions.isAuto, true),
      ),
    )
    .orderBy(desc(workspaceVersions.createdAt));

  if (autoSnapshots.length <= MAX_AUTO_SNAPSHOTS_PER_WORKSPACE) {
    return;
  }

  const idsToDelete = autoSnapshots
    .slice(MAX_AUTO_SNAPSHOTS_PER_WORKSPACE)
    .map((row) => row.id);

  await db
    .delete(workspaceVersions)
    .where(inArray(workspaceVersions.id, idsToDelete));
}

export async function listVersions(
  userId: string,
  workspaceId: string,
  db: Database = getDb(),
) {
  await assertWorkspaceOwned(db, userId, workspaceId);

  return db
    .select({
      id: workspaceVersions.id,
      workspaceId: workspaceVersions.workspaceId,
      createdBy: workspaceVersions.createdBy,
      versionNumber: workspaceVersions.versionNumber,
      label: workspaceVersions.label,
      isAuto: workspaceVersions.isAuto,
      thumbnail: workspaceVersions.thumbnail,
      elementCount: workspaceVersions.elementCount,
      createdAt: workspaceVersions.createdAt,
    })
    .from(workspaceVersions)
    .where(eq(workspaceVersions.workspaceId, workspaceId))
    .orderBy(desc(workspaceVersions.versionNumber));
}

export async function getVersionScene(
  userId: string,
  workspaceId: string,
  versionId: string,
  db: Database = getDb(),
) {
  await assertWorkspaceOwned(db, userId, workspaceId);

  const [version] = await db
    .select()
    .from(workspaceVersions)
    .where(
      and(
        eq(workspaceVersions.id, versionId),
        eq(workspaceVersions.workspaceId, workspaceId),
      ),
    )
    .limit(1);

  if (!version) {
    throw new NotFoundError("Version");
  }

  return version;
}

export async function createNamedVersion(
  userId: string,
  workspaceId: string,
  input: {
    label: string;
    sceneData: WorkspaceScenePayload;
    thumbnail?: string | null;
    elementCount: number;
  },
  db: Database = getDb(),
) {
  await assertWorkspaceOwned(db, userId, workspaceId);

  const trimmedLabel = input.label.trim();
  if (!trimmedLabel) {
    throw new ValidationError("Snapshot label is required");
  }

  const nextVersion = await getNextVersionNumber(db, workspaceId);

  const [created] = await db
    .insert(workspaceVersions)
    .values({
      workspaceId,
      createdBy: userId,
      versionNumber: nextVersion,
      label: trimmedLabel,
      isAuto: false,
      sceneData: input.sceneData,
      thumbnail: input.thumbnail ?? null,
      elementCount: input.elementCount,
    })
    .returning({
      id: workspaceVersions.id,
      workspaceId: workspaceVersions.workspaceId,
      createdBy: workspaceVersions.createdBy,
      versionNumber: workspaceVersions.versionNumber,
      label: workspaceVersions.label,
      isAuto: workspaceVersions.isAuto,
      thumbnail: workspaceVersions.thumbnail,
      elementCount: workspaceVersions.elementCount,
      createdAt: workspaceVersions.createdAt,
    });

  return created;
}

export async function maybeCreateAutoSnapshot(
  input: CreateVersionInput,
  db: Database = getDb(),
): Promise<void> {
  const [latest] = await db
    .select({
      createdAt: workspaceVersions.createdAt,
      elementCount: workspaceVersions.elementCount,
    })
    .from(workspaceVersions)
    .where(eq(workspaceVersions.workspaceId, input.workspaceId))
    .orderBy(desc(workspaceVersions.createdAt))
    .limit(1);

  if (latest) {
    const elapsedMs = Date.now() - latest.createdAt.getTime();
    if (elapsedMs < AUTO_SNAPSHOT_INTERVAL_MS) {
      return;
    }
  }

  const nextVersion = await getNextVersionNumber(db, input.workspaceId);

  await db.insert(workspaceVersions).values({
    workspaceId: input.workspaceId,
    createdBy: input.userId,
    versionNumber: nextVersion,
    label: input.label ?? null,
    isAuto: true,
    sceneData: input.sceneData,
    thumbnail: input.thumbnail ?? null,
    elementCount: input.elementCount,
  });

  await pruneOldAutoSnapshots(db, input.workspaceId);
}

export async function restoreVersion(
  userId: string,
  workspaceId: string,
  versionId: string,
  db: Database = getDb(),
) {
  return db.transaction(async (tx) => {
    const workspace = await assertWorkspaceOwned(tx, userId, workspaceId);

    const [target] = await tx
      .select()
      .from(workspaceVersions)
      .where(
        and(
          eq(workspaceVersions.id, versionId),
          eq(workspaceVersions.workspaceId, workspaceId),
        ),
      )
      .limit(1);

    if (!target) {
      throw new NotFoundError("Version");
    }

    const backupVersionNumber = await getNextVersionNumber(tx, workspaceId);

    await tx.insert(workspaceVersions).values({
      workspaceId,
      createdBy: userId,
      versionNumber: backupVersionNumber,
      label: `Backup before restore to v${target.versionNumber}`,
      isAuto: false,
      sceneData: workspace.sceneData,
      thumbnail: workspace.thumbnail,
      elementCount: workspace.elementCount,
    });

    const now = new Date();
    const [restored] = await tx
      .update(workspaces)
      .set({
        sceneData: target.sceneData,
        elementCount: target.elementCount,
        thumbnail: target.thumbnail ?? workspace.thumbnail,
        lastSavedAt: now,
        updatedAt: now,
      })
      .where(and(eq(workspaces.id, workspaceId), eq(workspaces.userId, userId)))
      .returning();

    return restored;
  });
}

export async function deleteVersion(
  userId: string,
  workspaceId: string,
  versionId: string,
  db: Database = getDb(),
): Promise<void> {
  await assertWorkspaceOwned(db, userId, workspaceId);

  const deleted = await db
    .delete(workspaceVersions)
    .where(
      and(
        eq(workspaceVersions.id, versionId),
        eq(workspaceVersions.workspaceId, workspaceId),
      ),
    )
    .returning({ id: workspaceVersions.id });

  if (deleted.length === 0) {
    throw new NotFoundError("Version");
  }
}
