import { describe, expect, it, vi } from "vitest";

import { ForbiddenError } from "../../errors/AppError";
import { buildCommentThreads, updateComment } from "../commentService";

import type { Database } from "../../db";

describe("commentService", () => {
  it("groups replies under root threads and filters by resolved status", () => {
    const now = new Date();
    const rows = [
      {
        id: "c-1",
        workspaceId: "ws-1",
        authorId: "u-1",
        authorName: "Alice",
        parentId: null,
        sceneX: 100,
        sceneY: 200,
        elementId: null,
        body: "Open thread",
        resolved: false,
        resolvedAt: null,
        resolvedBy: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "c-1-r1",
        workspaceId: "ws-1",
        authorId: "u-2",
        authorName: "Bob",
        parentId: "c-1",
        sceneX: null,
        sceneY: null,
        elementId: null,
        body: "Reply 1",
        resolved: false,
        resolvedAt: null,
        resolvedBy: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "c-2",
        workspaceId: "ws-1",
        authorId: "u-1",
        authorName: "Alice",
        parentId: null,
        sceneX: 300,
        sceneY: 400,
        elementId: null,
        body: "Resolved thread",
        resolved: true,
        resolvedAt: now,
        resolvedBy: "u-1",
        createdAt: now,
        updatedAt: now,
      },
    ];

    const open = buildCommentThreads(rows, "open");
    expect(open).toHaveLength(1);
    expect(open[0].id).toBe("c-1");
    expect(open[0].replies).toHaveLength(1);
    expect(open[0].replies[0].body).toBe("Reply 1");

    const resolved = buildCommentThreads(rows, "resolved");
    expect(resolved).toHaveLength(1);
    expect(resolved[0].id).toBe("c-2");
  });

  it("forbids non-author from editing another user's comment body", async () => {
    let selectCall = 0;
    const mockDb = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({
            limit: vi.fn(() => {
              selectCall += 1;
              if (selectCall === 1) {
                return Promise.resolve([{ id: "ws-1", userId: "u-owner" }]);
              }
              return Promise.resolve([
                {
                  id: "c-1",
                  workspaceId: "ws-1",
                  authorId: "u-author",
                  body: "Original",
                },
              ]);
            }),
          })),
        })),
      })),
    } as unknown as Database;

    await expect(
      updateComment("u-owner", "ws-1", "c-1", { body: "Tampered" }, mockDb),
    ).rejects.toThrowError(ForbiddenError);
  });
});
