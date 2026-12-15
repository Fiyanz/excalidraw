import { describe, expect, it, vi } from "vitest";

import { NotFoundError, ValidationError } from "../../errors/AppError";
import { createFolder, deleteFolder, updateFolder } from "../folderService";

import type { Database } from "../../db";

function createFolderDbMock(options: {
  ownedFolders?: Array<{ id: string; userId: string; parentId: string | null }>;
  allUserFolders?: Array<{ id: string; parentId: string | null }>;
  deletedIds?: Array<{ id: string }>;
}) {
  let selectCall = 0;
  const mockDb = {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => {
          selectCall += 1;
          if (selectCall === 1 && options.ownedFolders) {
            return {
              limit: vi.fn().mockResolvedValue(options.ownedFolders),
            };
          }
          if (options.allUserFolders) {
            return Promise.resolve(options.allUserFolders);
          }
          return {
            limit: vi.fn().mockResolvedValue(options.ownedFolders ?? []),
          };
        }),
      })),
    })),
    insert: vi.fn(() => ({
      values: vi.fn((vals) => ({
        returning: vi.fn().mockResolvedValue([{ id: "f-new", ...vals }]),
      })),
    })),
    update: vi.fn(() => ({
      set: vi.fn((vals) => ({
        where: vi.fn(() => ({
          returning: vi.fn().mockResolvedValue([{ id: "f-1", ...vals }]),
        })),
      })),
    })),
    delete: vi.fn(() => ({
      where: vi.fn(() => ({
        returning: vi.fn().mockResolvedValue(options.deletedIds ?? []),
      })),
    })),
  };

  return mockDb as unknown as Database;
}

describe("folderService", () => {
  it("rejects empty folder names on create", async () => {
    const db = createFolderDbMock({});
    await expect(
      createFolder("user-1", { name: "   " }, db),
    ).rejects.toThrowError(ValidationError);
  });

  it("rejects self-parenting on update", async () => {
    const db = createFolderDbMock({
      ownedFolders: [{ id: "f-1", userId: "user-1", parentId: null }],
    });

    await expect(
      updateFolder("user-1", "f-1", { parentId: "f-1" }, db),
    ).rejects.toThrowError(ValidationError);
  });

  it("rejects moving a folder into its own descendant (cycle detection)", async () => {
    const db = createFolderDbMock({
      ownedFolders: [{ id: "f-a", userId: "user-1", parentId: null }],
      allUserFolders: [
        { id: "f-a", parentId: null },
        { id: "f-b", parentId: "f-a" },
        { id: "f-c", parentId: "f-b" },
      ],
    });

    await expect(
      updateFolder("user-1", "f-a", { parentId: "f-c" }, db),
    ).rejects.toThrowError(ValidationError);
  });

  it("throws NotFoundError when deleting a folder not owned by user", async () => {
    const db = createFolderDbMock({ deletedIds: [] });
    await expect(deleteFolder("user-1", "missing-id", db)).rejects.toThrowError(
      NotFoundError,
    );
  });
});
