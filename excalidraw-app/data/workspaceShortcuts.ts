import { getShortcutKey } from "@excalidraw/excalidraw/shortcut";

export type WorkspaceShortcutAction = "open" | "save" | "history";

export const WORKSPACE_SHORTCUTS = {
  open: getShortcutKey("Shift+Alt+W"),
  save: getShortcutKey("CtrlOrCmd+S"),
  history: getShortcutKey("Shift+Alt+H"),
} as const;

type ShortcutKeyEvent = Pick<
  KeyboardEvent,
  "ctrlKey" | "metaKey" | "shiftKey" | "altKey" | "key" | "code"
>;

function matchesLetter(
  event: ShortcutKeyEvent,
  letter: string,
  code: string,
): boolean {
  return event.code === code || event.key.toLowerCase() === letter;
}

export function matchWorkspaceShortcut(
  event: ShortcutKeyEvent,
): WorkspaceShortcutAction | null {
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;

  if (
    hasPrimaryModifier &&
    !event.shiftKey &&
    !event.altKey &&
    matchesLetter(event, "s", "KeyS")
  ) {
    return "save";
  }

  if (
    event.altKey &&
    event.shiftKey &&
    !hasPrimaryModifier &&
    matchesLetter(event, "w", "KeyW")
  ) {
    return "open";
  }

  if (
    event.altKey &&
    event.shiftKey &&
    !hasPrimaryModifier &&
    matchesLetter(event, "h", "KeyH")
  ) {
    return "history";
  }

  return null;
}
