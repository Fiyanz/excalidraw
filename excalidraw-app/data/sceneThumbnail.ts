import {
  THEME,
  exportScene,
  getNonDeletedElements,
} from "@excalidraw/excalidraw";
import { getDataURL } from "@excalidraw/excalidraw/data/blob";

import type {
  ExcalidrawFrameLikeElement,
  NonDeleted,
} from "@excalidraw/element/types";
import type {
  AppState,
  BinaryFileData,
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";

import type { WorkspaceStoredFile } from "./workspaceApi";

export function extractPersistedAppState(
  appState: Partial<AppState>,
): Record<string, unknown> {
  return {
    viewBackgroundColor: appState.viewBackgroundColor,
    zoom: appState.zoom,
    scrollX: appState.scrollX,
    scrollY: appState.scrollY,
    theme: appState.theme,
    gridSize: appState.gridSize,
    gridStep: appState.gridStep,
  };
}

export function storedFilesToBinaryFiles(
  storedFiles: readonly WorkspaceStoredFile[],
): BinaryFiles {
  const result: BinaryFiles = {};
  for (const file of storedFiles) {
    const dataURL = file.dataUrl || file.blobUrl;
    if (!dataURL) {
      continue;
    }
    result[file.id as keyof BinaryFiles] = {
      id: file.id as BinaryFileData["id"],
      mimeType: file.mimeType as BinaryFileData["mimeType"],
      dataURL: dataURL as BinaryFileData["dataURL"],
      created: Date.now(),
    };
  }
  return result;
}

export async function generateSceneThumbnail(
  excalidrawAPI: ExcalidrawImperativeAPI,
  options: {
    frame?: NonDeleted<ExcalidrawFrameLikeElement>;
    maxWidthOrHeight?: number;
  } = {},
): Promise<string | null> {
  const elements = getNonDeletedElements(excalidrawAPI.getSceneElements());
  if (elements.length === 0) {
    return null;
  }

  try {
    const appState = excalidrawAPI.getAppState();
    const blob = await exportScene({
      type: "jpeg",
      data: {
        elements,
        appState,
        files: excalidrawAPI.getFiles(),
      },
      config: {
        exportingFrame: options.frame,
        maxWidthOrHeight: options.maxWidthOrHeight ?? 360,
        quality: 0.72,
        theme: appState.theme === THEME.DARK ? THEME.DARK : THEME.LIGHT,
      },
    });
    return await getDataURL(blob);
  } catch {
    return null;
  }
}
