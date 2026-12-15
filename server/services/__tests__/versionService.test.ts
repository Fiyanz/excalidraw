import { describe, expect, it, vi } from "vitest";

import { maybeCreateAutoSnapshot, restoreVersion } from "../versionService";

import type { Database } from "../../db";

describe("versionService", () => {
  it("skips auto-snapshot when latest snapshot is within 10 minutes", async () => {
    const insertValues = vi.fn();
    const mockDb = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => ({
            orderBy: vi.fn(() => ({
              limit: vi.fn().mockResolvedValue([
                {
                  createdAt: new Date(Date.now() - 2 * 60 * 1000),
                  elementCount: 5,
                },
              ]),
            })),
          })),
        })),
      })),
      insert: vi.fn(() => ({ values: insertValues })),
    } as unknown as Database;

    await maybeCreateAutoSnapshot(
      {
        workspaceId: "ws-1",
        userId: "user-1",
        isAuto: true,
        sceneData: { elements: [], appState: {} },
        elementCount: 5,
      },
      mockDb,
    );

    expect(insertValues).not.toHaveBeenCalled();
  });

  it("creates auto-snapshot and prunes auto-snapshots older than 30 entries", async () => {
    let selectCall = 0;
    const inserted: unknown[] = [];
    const deletedCalls: unknown[] = [];

    const thirtyTwoAutos = Array.from({ length: 32 }, (_, idx) => ({
      id: `auto-${idx}`,
    }));

    const mockDb = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => {
            selectCall += 1;
            if (selectCall === 1) {
              return {
                orderBy: vi.fn(() => ({
                  limit: vi.fn().mockResolvedValue([
                    {
                      createdAt: new Date(Date.now() - 15 * 60 * 1000),
                      elementCount: 3,
                    },
                  ]),
                })),
              };
            }
            if (selectCall === 2) {
              return Promise.resolve([{ maxVersion: 40 }]);
            }
            return {
              orderBy: vi.fn().mockResolvedValue(thirtyTwoAutos),
            };
          }),
        })),
      })),
      insert: vi.fn(() => ({
        values: vi.fn((vals) => {
          inserted.push(vals);
          return Promise.resolve();
        }),
      })),
      delete: vi.fn(() => ({
        where: vi.fn((arg) => {
          deletedCalls.push(arg);
          return Promise.resolve();
        }),
      })),
    } as unknown as Database;

    await maybeCreateAutoSnapshot(
      {
        workspaceId: "ws-1",
        userId: "user-1",
        isAuto: true,
        sceneData: { elements: [], appState: {} },
        elementCount: 4,
      },
      mockDb,
    );

    expect(inserted).toHaveLength(1);
    expect((inserted[0] as { versionNumber: number }).versionNumber).toBe(41);
    expect(deletedCalls).toHaveLength(1);
  });

  it("creates a backup snapshot inside transaction before restoring target version", async () => {
    let selectCall = 0;
    const insertedSnapshots: Array<{ label?: string; versionNumber: number }> =
      [];

    const txMock = {
      select: vi.fn(() => ({
        from: vi.fn(() => ({
          where: vi.fn(() => {
            selectCall += 1;
            if (selectCall === 1) {
              return {
                limit: vi.fn().mockResolvedValue([
                  {
                    id: "ws-1",
                    userId: "user-1",
                    sceneData: { elements: [{ id: "curr" }], appState: {} },
                    thumbnail: null,
                    elementCount: 1,
                  },
                ]),
              };
            }
            if (selectCall === 2) {
              return {
                limit: vi.fn().mockResolvedValue([
                  {
                    id: "ver-2",
                    workspaceId: "ws-1",
                    versionNumber: 2,
                    sceneData: { elements: [{ id: "old" }], appState: {} },
                    thumbnail: "thumb-old",
                    elementCount: 1,
                  },
                ]),
              };
            }
            return Promise.resolve([{ maxVersion: 5 }]);
          }),
        })),
      })),
      insert: vi.fn(() => ({
        values: vi.fn((vals) => {
          insertedSnapshots.push(vals);
          return Promise.resolve();
        }),
      })),
      update: vi.fn(() => ({
        set: vi.fn((vals) => ({
          where: vi.fn(() => ({
            returning: vi.fn().mockResolvedValue([{ id: "ws-1", ...vals }]),
          })),
        })),
      })),
    };

    const mockDb = {
      transaction: vi.fn(async (fn) => fn(txMock)),
    } as unknown as Database;

    const restored = await restoreVersion("user-1", "ws-1", "ver-2", mockDb);

    expect(insertedSnapshots).toHaveLength(1);
    expect(insertedSnapshots[0].versionNumber).toBe(6);
    expect(insertedSnapshots[0].label).toBe("Backup before restore to v2");
    expect(restored.sceneData).toEqual({
      elements: [{ id: "old" }],
      appState: {},
    });
  });
});
