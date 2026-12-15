import { describe, expect, it } from "vitest";

import { matchWorkspaceShortcut } from "./workspaceShortcuts";

function keyEvent(
  overrides: Partial<
    Pick<
      KeyboardEvent,
      "ctrlKey" | "metaKey" | "shiftKey" | "altKey" | "key" | "code"
    >
  >,
) {
  return {
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    key: "",
    code: "",
    ...overrides,
  };
}

describe("matchWorkspaceShortcut", () => {
  it("matches Shift+Alt+W for opening workspaces, including macOS dead-key output", () => {
    expect(
      matchWorkspaceShortcut(
        keyEvent({ shiftKey: true, altKey: true, key: "W", code: "KeyW" }),
      ),
    ).toBe("open");

    expect(
      matchWorkspaceShortcut(
        keyEvent({ shiftKey: true, altKey: true, key: "„", code: "KeyW" }),
      ),
    ).toBe("open");
  });

  it("matches Ctrl+S and Cmd+S for cloud save", () => {
    expect(
      matchWorkspaceShortcut(
        keyEvent({ ctrlKey: true, key: "s", code: "KeyS" }),
      ),
    ).toBe("save");

    expect(
      matchWorkspaceShortcut(
        keyEvent({ metaKey: true, key: "s", code: "KeyS" }),
      ),
    ).toBe("save");
  });

  it("matches Shift+Alt+H for version history", () => {
    expect(
      matchWorkspaceShortcut(
        keyEvent({ shiftKey: true, altKey: true, key: "H", code: "KeyH" }),
      ),
    ).toBe("history");
  });

  it("ignores browser-conflicting or Excalidraw-native combinations", () => {
    // Ctrl+Shift+S belongs to Excalidraw's local .excalidraw download
    expect(
      matchWorkspaceShortcut(
        keyEvent({ ctrlKey: true, shiftKey: true, key: "S", code: "KeyS" }),
      ),
    ).toBeNull();

    // Ctrl+Shift+W is browser close-window
    expect(
      matchWorkspaceShortcut(
        keyEvent({ ctrlKey: true, shiftKey: true, key: "W", code: "KeyW" }),
      ),
    ).toBeNull();

    // Alt+W without Shift belongs to Excalidraw text autoResize
    expect(
      matchWorkspaceShortcut(
        keyEvent({ altKey: true, key: "w", code: "KeyW" }),
      ),
    ).toBeNull();

    // Plain letters belong to Excalidraw canvas shortcuts
    expect(matchWorkspaceShortcut(keyEvent({ key: "w", code: "KeyW" }))).toBe(
      null,
    );
  });
});
