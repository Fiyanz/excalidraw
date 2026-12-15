import React, { useCallback, useEffect, useState } from "react";

import { Dialog } from "@excalidraw/excalidraw/components/Dialog";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import {
  extractPersistedAppState,
  generateSceneThumbnail,
  storedFilesToBinaryFiles,
} from "../../data/sceneThumbnail";
import { workspaceApi } from "../../data/workspaceApi";
import { resolveWorkspaceName } from "../../data/workspaceNaming";
import {
  EditIcon,
  ExcalLogo,
  LinkIcon,
  PlusIcon,
  RestoreIcon,
  SearchIcon,
  TrashIcon,
} from "../icons";

import { FolderTree } from "./FolderTree";

import "./WorkspaceExplorer.scss";

import type {
  FolderItem,
  WorkspaceDetail,
  WorkspaceSummary,
} from "../../data/workspaceApi";
import type { ActiveFolderSelection } from "./FolderTree";

interface WorkspaceExplorerProps {
  excalidrawAPI: ExcalidrawImperativeAPI;
  activeWorkspaceId: string | null;
  onClose: () => void;
  onWorkspaceLoaded: (workspace: WorkspaceDetail) => void;
  onWorkspaceDeleted: (id: string) => void;
  onWorkspaceRenamed: (id: string, name: string) => void;
  onShareWorkspace: (workspace: WorkspaceSummary) => void;
}

export const WorkspaceExplorer: React.FC<WorkspaceExplorerProps> = ({
  excalidrawAPI,
  activeWorkspaceId,
  onClose,
  onWorkspaceLoaded,
  onWorkspaceDeleted,
  onWorkspaceRenamed,
  onShareWorkspace,
}) => {
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [selectedFolder, setSelectedFolder] =
    useState<ActiveFolderSelection>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"updatedAt" | "name">("updatedAt");
  const [newName, setNewName] = useState("");
  const [saveCurrentCanvas, setSaveCurrentCanvas] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renamingText, setRenamingText] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const isTrash = selectedFolder === "trash";
      const folderId =
        selectedFolder === "all" || isTrash ? undefined : selectedFolder;

      const [folderList, wsList] = await Promise.all([
        workspaceApi.listFolders(),
        workspaceApi.listWorkspaces({
          folderId,
          query: searchQuery,
          sort: sortBy,
          trash: isTrash,
        }),
      ]);
      setFolders(folderList);
      setWorkspaces(wsList);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load workspaces.",
      );
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedFolder, sortBy]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) {
      return;
    }

    const resolvedName = resolveWorkspaceName(
      newName,
      workspaces.map((ws) => ws.name),
    );

    setBusy(true);
    setError(null);
    try {
      const targetFolderId =
        selectedFolder !== "all" &&
        selectedFolder !== "uncategorized" &&
        selectedFolder !== "trash"
          ? selectedFolder
          : null;

      let sceneData:
        | { elements: unknown[]; appState: Record<string, unknown> }
        | undefined;
      let thumbnail: string | null = null;

      if (saveCurrentCanvas) {
        sceneData = {
          elements: excalidrawAPI.getSceneElements() as unknown[],
          appState: extractPersistedAppState(excalidrawAPI.getAppState()),
        };
        thumbnail = await generateSceneThumbnail(excalidrawAPI);
      }

      const created = await workspaceApi.createWorkspace({
        name: resolvedName,
        folderId: targetFolderId,
        sceneData,
        thumbnail,
      });

      if (saveCurrentCanvas) {
        const files = excalidrawAPI.getFiles();
        for (const [fileId, fileData] of Object.entries(files)) {
          if (fileData?.dataURL) {
            await workspaceApi.uploadWorkspaceFile(created.id, fileId, {
              mimeType: fileData.mimeType,
              dataUrl: fileData.dataURL,
            });
          }
        }
      } else {
        excalidrawAPI.updateScene({ elements: [] });
      }

      const detail = await workspaceApi.loadWorkspace(created.id);
      onWorkspaceLoaded(detail);
      excalidrawAPI.setToast({
        message: `Workspace "${detail.name}" created`,
        duration: 2500,
      });
      setNewName("");
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create workspace.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleOpenWorkspace = async (id: string) => {
    setBusy(true);
    setError(null);
    try {
      const detail = await workspaceApi.loadWorkspace(id);
      const binaryFiles = storedFilesToBinaryFiles(detail.files);
      if (Object.keys(binaryFiles).length > 0) {
        excalidrawAPI.addFiles(Object.values(binaryFiles));
      }
      excalidrawAPI.updateScene({
        elements: (detail.scene.elements || []) as any,
        appState: (detail.scene.appState || {}) as any,
      });
      onWorkspaceLoaded(detail);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to open workspace.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRenameSubmit = async (id: string) => {
    const trimmed = renamingText.trim();
    setRenamingId(null);
    if (!trimmed) {
      return;
    }
    try {
      const updated = await workspaceApi.updateWorkspaceMeta(id, {
        name: trimmed,
      });
      setWorkspaces((prev) => prev.map((w) => (w.id === id ? updated : w)));
      onWorkspaceRenamed(id, updated.name);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to rename workspace.",
      );
    }
  };

  const handleMoveFolder = async (id: string, folderId: string | null) => {
    try {
      await workspaceApi.updateWorkspaceMeta(id, { folderId });
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to move workspace.",
      );
    }
  };

  const handleDelete = async (id: string, permanent: boolean) => {
    try {
      await workspaceApi.deleteWorkspace(id, permanent);
      setWorkspaces((prev) => prev.filter((w) => w.id !== id));
      onWorkspaceDeleted(id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete workspace.",
      );
    }
  };

  const handleRestore = async (id: string) => {
    try {
      await workspaceApi.updateWorkspaceMeta(id, { restore: true });
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to restore workspace.",
      );
    }
  };

  return (
    <Dialog
      onCloseRequest={onClose}
      title="Cloud Workspaces"
      size="wide"
      className="ws-explorer-dialog"
      autofocus={false}
    >
      <div className="ws-explorer" data-prevent-excalidraw-shortcuts="true">
        <FolderTree
          folders={folders}
          selected={selectedFolder}
          onSelect={setSelectedFolder}
          onCreateFolder={async (name, parentId) => {
            await workspaceApi.createFolder({ name, parentId });
            await fetchData();
          }}
          onRenameFolder={async (id, name) => {
            await workspaceApi.updateFolder(id, { name });
            await fetchData();
          }}
          onDeleteFolder={async (id) => {
            await workspaceApi.deleteFolder(id);
            if (selectedFolder === id) {
              setSelectedFolder("all");
            }
            await fetchData();
          }}
        />

        <div className="ws-explorer__main">
          {selectedFolder !== "trash" && (
            <form
              className="ws-explorer__create"
              onSubmit={handleCreateWorkspace}
            >
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Workspace name (default: Untitled Workspace)"
                autoFocus
                disabled={busy}
              />
              <label className="ws-explorer__checkbox">
                <input
                  type="checkbox"
                  checked={saveCurrentCanvas}
                  onChange={(e) => setSaveCurrentCanvas(e.target.checked)}
                />
                <span>Include current canvas</span>
              </label>
              <button type="submit" disabled={busy}>
                {busy ? (
                  "Saving..."
                ) : (
                  <>
                    {PlusIcon}
                    <span>Create</span>
                  </>
                )}
              </button>
            </form>
          )}

          <div className="ws-explorer__toolbar">
            <div className="ws-explorer__search-wrap">
              <span className="ws-explorer__search-icon">{SearchIcon}</span>
              <input
                type="search"
                className="ws-explorer__search"
                placeholder="Search workspaces..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <select
              className="ws-explorer__sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value === "name" ? "name" : "updatedAt")
              }
            >
              <option value="updatedAt">Recently updated</option>
              <option value="name">Name (A-Z)</option>
            </select>
          </div>

          {error && <div className="ws-explorer__error">{error}</div>}

          <div className="ws-explorer__grid">
            {loading ? (
              <div className="ws-explorer__empty">Loading workspaces...</div>
            ) : workspaces.length === 0 ? (
              <div className="ws-explorer__empty">
                {selectedFolder === "trash"
                  ? "Trash is empty."
                  : "No workspaces here yet. Create one above!"}
              </div>
            ) : (
              workspaces.map((ws) => (
                <div
                  key={ws.id}
                  className={`ws-card ${
                    ws.id === activeWorkspaceId ? "is-active" : ""
                  }`}
                  onClick={() => {
                    if (selectedFolder !== "trash" && renamingId !== ws.id) {
                      handleOpenWorkspace(ws.id);
                    }
                  }}
                >
                  <div className="ws-card__thumb">
                    {ws.thumbnail ? (
                      <img src={ws.thumbnail} alt={ws.name} />
                    ) : (
                      <span className="ws-card__thumb-placeholder">
                        {ExcalLogo}
                      </span>
                    )}
                    {ws.isPublic && (
                      <span className="ws-card__badge">Shared</span>
                    )}
                  </div>

                  <div className="ws-card__body">
                    {renamingId === ws.id ? (
                      <input
                        type="text"
                        className="ws-card__rename"
                        value={renamingText}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setRenamingText(e.target.value)}
                        onBlur={() => handleRenameSubmit(ws.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleRenameSubmit(ws.id);
                          } else if (e.key === "Escape") {
                            setRenamingId(null);
                          }
                        }}
                      />
                    ) : (
                      <div className="ws-card__title" title={ws.name}>
                        {ws.name}
                      </div>
                    )}

                    <div className="ws-card__meta">
                      <span>{ws.elementCount} items</span>
                      <span>{new Date(ws.updatedAt).toLocaleDateString()}</span>
                    </div>

                    <div
                      className="ws-card__actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {selectedFolder === "trash" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRestore(ws.id)}
                          >
                            {RestoreIcon}
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            className="is-danger"
                            onClick={() => handleDelete(ws.id, true)}
                          >
                            Delete Forever
                          </button>
                        </>
                      ) : (
                        <>
                          <select
                            className="ws-card__move"
                            value={ws.folderId || ""}
                            title="Move to folder"
                            onChange={(e) =>
                              handleMoveFolder(ws.id, e.target.value || null)
                            }
                          >
                            <option value="">Uncategorized</option>
                            {folders.map((folder) => (
                              <option key={folder.id} value={folder.id}>
                                {folder.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            title="Share"
                            aria-label="Share workspace"
                            onClick={() => onShareWorkspace(ws)}
                          >
                            {LinkIcon}
                          </button>
                          <button
                            type="button"
                            title="Rename"
                            aria-label="Rename workspace"
                            onClick={() => {
                              setRenamingId(ws.id);
                              setRenamingText(ws.name);
                            }}
                          >
                            {EditIcon}
                          </button>
                          <button
                            type="button"
                            title="Move to trash"
                            aria-label="Move to trash"
                            className="is-danger"
                            onClick={() => handleDelete(ws.id, false)}
                          >
                            {TrashIcon}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
};
