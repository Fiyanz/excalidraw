import { useCallback, useEffect, useRef, useState } from "react";
import { getSceneVersion } from "@excalidraw/excalidraw";

import type { ExcalidrawElement } from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import {
  extractPersistedAppState,
  generateSceneThumbnail,
} from "../data/sceneThumbnail";
import { workspaceApi } from "../data/workspaceApi";

export type WorkspaceSaveStatus =
  | "idle"
  | "unsaved"
  | "saving"
  | "saved"
  | "error";

const AUTO_SAVE_DEBOUNCE_MS = 3000;
const THUMBNAIL_THROTTLE_MS = 15_000;

interface UseWorkspaceAutoSaveOptions {
  excalidrawAPI: ExcalidrawImperativeAPI | null;
  activeWorkspaceId: string | null;
  presentationOrder: string[];
  isAuthenticated: boolean;
}

export function useWorkspaceAutoSave({
  excalidrawAPI,
  activeWorkspaceId,
  presentationOrder,
  isAuthenticated,
}: UseWorkspaceAutoSaveOptions) {
  const [saveStatus, setSaveStatus] = useState<WorkspaceSaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const syncedFileIdsRef = useRef<Set<string>>(new Set());
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastThumbAtRef = useRef<number>(0);
  const isSavingRef = useRef(false);
  const lastSceneVersionRef = useRef<number>(-1);

  const clearPendingTimer = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const uploadUnsyncedFiles = useCallback(
    async (workspaceId: string) => {
      if (!excalidrawAPI) {
        return;
      }
      const files = excalidrawAPI.getFiles();
      const entries = Object.entries(files);
      for (const [fileId, fileData] of entries) {
        if (syncedFileIdsRef.current.has(fileId) || !fileData?.dataURL) {
          continue;
        }
        await workspaceApi.uploadWorkspaceFile(workspaceId, fileId, {
          mimeType: fileData.mimeType,
          dataUrl: fileData.dataURL,
        });
        syncedFileIdsRef.current.add(fileId);
      }
    },
    [excalidrawAPI],
  );

  const saveNow = useCallback(
    async (forceThumbnail = false): Promise<boolean> => {
      if (
        !activeWorkspaceId ||
        !excalidrawAPI ||
        !isAuthenticated ||
        isSavingRef.current
      ) {
        return false;
      }

      clearPendingTimer();
      isSavingRef.current = true;
      setSaveStatus("saving");

      try {
        await uploadUnsyncedFiles(activeWorkspaceId);

        const now = Date.now();
        const shouldRefreshThumb =
          forceThumbnail ||
          now - lastThumbAtRef.current >= THUMBNAIL_THROTTLE_MS;
        let thumbnail: string | null | undefined;
        if (shouldRefreshThumb) {
          thumbnail = await generateSceneThumbnail(excalidrawAPI);
          lastThumbAtRef.current = now;
        }

        const elements = excalidrawAPI.getSceneElements();
        const appState = excalidrawAPI.getAppState();

        await workspaceApi.saveWorkspace(activeWorkspaceId, {
          elements: elements as unknown[],
          appState: extractPersistedAppState(appState),
          presentationOrder,
          ...(thumbnail !== undefined ? { thumbnail } : {}),
        });

        setSaveStatus("saved");
        setLastSavedAt(new Date());
        return true;
      } catch (error) {
        console.error("Failed to save workspace:", error);
        setSaveStatus("error");
        return false;
      } finally {
        isSavingRef.current = false;
      }
    },
    [
      activeWorkspaceId,
      clearPendingTimer,
      excalidrawAPI,
      isAuthenticated,
      presentationOrder,
      uploadUnsyncedFiles,
    ],
  );

  const scheduleMetadataSave = useCallback(() => {
    if (!activeWorkspaceId || !isAuthenticated) {
      return;
    }
    setSaveStatus((prev) => (prev === "saving" ? prev : "unsaved"));
    clearPendingTimer();
    debounceTimerRef.current = setTimeout(() => {
      saveNow(false);
    }, AUTO_SAVE_DEBOUNCE_MS);
  }, [activeWorkspaceId, clearPendingTimer, isAuthenticated, saveNow]);

  const scheduleAutoSave = useCallback(
    (elements: readonly ExcalidrawElement[]) => {
      if (!activeWorkspaceId || !isAuthenticated) {
        return;
      }
      const nextVersion = getSceneVersion(elements);
      if (nextVersion === lastSceneVersionRef.current) {
        return;
      }
      lastSceneVersionRef.current = nextVersion;
      scheduleMetadataSave();
    },
    [activeWorkspaceId, isAuthenticated, scheduleMetadataSave],
  );

  const markWorkspaceLoaded = useCallback(
    (syncedFileIds: string[], initialSceneVersion = 0) => {
      clearPendingTimer();
      lastSceneVersionRef.current = initialSceneVersion;
      syncedFileIdsRef.current = new Set(syncedFileIds);
      lastThumbAtRef.current = 0;
      setSaveStatus("saved");
      setLastSavedAt(new Date());
    },
    [clearPendingTimer],
  );

  const resetAutoSave = useCallback(() => {
    clearPendingTimer();
    lastSceneVersionRef.current = -1;
    syncedFileIdsRef.current = new Set();
    setSaveStatus("idle");
    setLastSavedAt(null);
  }, [clearPendingTimer]);

  useEffect(() => {
    return () => clearPendingTimer();
  }, [clearPendingTimer]);

  return {
    saveStatus,
    lastSavedAt,
    saveNow,
    scheduleAutoSave,
    scheduleMetadataSave,
    markWorkspaceLoaded,
    resetAutoSave,
  };
}
