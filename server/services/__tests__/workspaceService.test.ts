import { describe, expect, it, vi } from "vitest";

import { NotFoundError, ValidationError } from "../../errors/AppError";
import {
  createWorkspace,
  deleteWorkspace,
  updateWorkspaceMeta,
} from "../workspaceService";

import type { Database } from "../../db";

function createWorkspaceDbMock(options: {
  existingWorkspace?: Record<string, unknown> | null;
}) {
  let capturedUpdateSet: Record<string, unknown> | null = null;
  let hardDeleted = false;

  const mockDb = {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi
            .fn()
            .mockResolvedValue(
              options.existingWorkspace ? [options.existingWorkspace] : [],
            ),
        })),
      })),
    })),
    insert: vi.fn(() => ({
      values: vi.fn((vals) => ({
        returning: vi.fn().mockResolvedValue([{ id: "ws-new", ...vals }]),
      })),
    })),
    update: vi.fn(() => ({
      set: vi.fn((vals) => {
        capturedUpdateSet = vals;
        return {
          where: vi.fn(() => ({
            returning: vi.fn().mockResolvedValue([{ id: "ws-1", ...vals }]),
          })),
        };
      }),
    })),
    delete: vi.fn(() => ({
      where: vi.fn(() => {
        hardDeleted = true;
        return Promise.resolve();
      }),
    })),
  };

  return {
    db: mockDb as unknown as Database,
    getUpdateSet: () => capturedUpdateSet,
    wasHardDeleted: () => hardDeleted,
  };
}

describe("workspaceService", () => {
  it("rejects empty workspace name on create", async () => {
    const { db } = createWorkspaceDbMock({});
    await expect(
      createWorkspace("user-1", { name: "   " }, db),
    ).rejects.toThrowError(ValidationError);
  });

  it("throws NotFoundError when workspace does not exist for user", async () => {
    const { db } = createWorkspaceDbMock({ existingWorkspace: null });
    await expect(
      updateWorkspaceMeta("user-1", "ws-missing", { name: "Renamed" }, db),
    ).rejects.toThrowError(NotFoundError);
  });

  it("generates a cryptographic shareToken when enabling public sharing", async () => {
    const { db, getUpdateSet } = createWorkspaceDbMock({
      existingWorkspace: {
        id: "ws-1",
        userId: "user-1",
        name: "My Board",
        shareToken: null,
        isPublic: false,
      },
    });

    await updateWorkspaceMeta("user-1", "ws-1", { isPublic: true }, db);
    const patch = getUpdateSet();
    expect(patch?.isPublic).toBe(true);
    expect(typeof patch?.shareToken).toBe("string");
    expect((patch?.shareToken as string).length).toBeGreaterThanOrEqual(20);
  });

  it("soft-deletes by setting deletedAt and disabling public share", async () => {
    const { db, getUpdateSet, wasHardDeleted } = createWorkspaceDbMock({
      existingWorkspace: { id: "ws-1", userId: "user-1" },
    });

    await deleteWorkspace("user-1", "ws-1", { permanent: false }, db);
    expect(wasHardDeleted()).toBe(false);
    expect(getUpdateSet()?.deletedAt).toBeInstanceOf(Date);
    expect(getUpdateSet()?.isPublic).toBe(false);
  });

  it("hard-deletes when permanent=true", async () => {
    const { db, wasHardDeleted } = createWorkspaceDbMock({
      existingWorkspace: { id: "ws-1", userId: "user-1" },
    });

    await deleteWorkspace("user-1", "ws-1", { permanent: true }, db);
    expect(wasHardDeleted()).toBe(true);
  });
});
