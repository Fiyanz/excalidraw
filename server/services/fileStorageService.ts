import { put } from "@vercel/blob";
import { and, eq } from "drizzle-orm";

import { getDb } from "../db";
import { workspaceFiles } from "../db/schema";
import { NotFoundError, ValidationError } from "../errors/AppError";

import type { Database } from "../db";

// Stay under Vercel Serverless Function's 4.5 MB request body ceiling
export const MAX_FILE_UPLOAD_BYTES = 4 * 1024 * 1024;

export interface SaveWorkspaceFileInput {
  workspaceId: string;
  fileId: string;
  mimeType: string;
  dataUrl: string;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) {
    return Buffer.byteLength(dataUrl, "utf8");
  }
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

function decodeDataUrlBuffer(dataUrl: string): Buffer {
  const commaIdx = dataUrl.indexOf(",");
  const payload = commaIdx === -1 ? dataUrl : dataUrl.slice(commaIdx + 1);
  return Buffer.from(payload, "base64");
}

async function uploadToVercelBlobIfConfigured(
  input: SaveWorkspaceFileInput,
): Promise<string | null> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return null;
  }

  const buffer = decodeDataUrlBuffer(input.dataUrl);
  const key = `workspaces/${input.workspaceId}/${input.fileId}`;
  const blob = await put(key, buffer, {
    access: "public",
    contentType: input.mimeType,
    allowOverwrite: true,
  });

  return blob.url;
}

export async function saveWorkspaceFile(
  input: SaveWorkspaceFileInput,
  db: Database = getDb(),
) {
  const sizeBytes = estimateDataUrlBytes(input.dataUrl);
  if (sizeBytes > MAX_FILE_UPLOAD_BYTES) {
    throw new ValidationError("File size exceeds 4 MiB limit");
  }

  const blobUrl = await uploadToVercelBlobIfConfigured(input);
  const storedDataUrl = blobUrl ? null : input.dataUrl;

  const [saved] = await db
    .insert(workspaceFiles)
    .values({
      workspaceId: input.workspaceId,
      id: input.fileId,
      mimeType: input.mimeType,
      dataUrl: storedDataUrl,
      blobUrl,
      sizeBytes,
    })
    .onConflictDoUpdate({
      target: [workspaceFiles.workspaceId, workspaceFiles.id],
      set: {
        mimeType: input.mimeType,
        dataUrl: storedDataUrl,
        blobUrl,
        sizeBytes,
      },
    })
    .returning();

  return saved;
}

export async function listWorkspaceFiles(
  workspaceId: string,
  db: Database = getDb(),
) {
  return db
    .select()
    .from(workspaceFiles)
    .where(eq(workspaceFiles.workspaceId, workspaceId));
}

export async function getWorkspaceFile(
  workspaceId: string,
  fileId: string,
  db: Database = getDb(),
) {
  const [file] = await db
    .select()
    .from(workspaceFiles)
    .where(
      and(
        eq(workspaceFiles.workspaceId, workspaceId),
        eq(workspaceFiles.id, fileId),
      ),
    )
    .limit(1);

  if (!file) {
    throw new NotFoundError("File");
  }

  return file;
}
