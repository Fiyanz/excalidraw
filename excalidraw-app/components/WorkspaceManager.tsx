import React, { useCallback, useEffect, useRef, useState } from "react";

import {
  workspaceApi,
  type Workspace,
} from "../data/workspaceApi";

import "./WorkspaceManager.scss";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

interface WorkspaceManagerProps {
  excalidrawAPI: ExcalidrawImperativeAPI;
  onClose: () => void;
  activeWorkspaceId: string | null;
  onWorkspaceChange: (id: string | null, name: string | null) => void;
}

export const WorkspaceManager: React.FC<WorkspaceManagerProps> = ({
  excalidrawAPI,
  onClose,
  activeWorkspaceId: externalActiveId,
  onWorkspaceChange,
}) => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(
    externalActiveId,
  );
  const [showNewInput, setShowNewInput] = useState(false);
  const [newName, setNewName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [saving, setSaving] = useState(false);
  const newInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const loadWorkspaces = useCallback(async () => {
    try {
      setLoading(true);
      const list = await workspaceApi.listWorkspaces();
      setWorkspaces(list);
    } catch (error) {
      console.error("Failed to load workspaces:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    if (showNewInput && newInputRef.current) {
      newInputRef.current.focus();
    }
  }, [showNewInput]);

  useEffect(() => {
    if (renamingId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renamingId]);

  const handleCreate = async () => {
    if (!newName.trim()) {
      return;
    }
    try {
      const workspace = await workspaceApi.createWorkspace(newName.trim());
      setWorkspaces((prev) => [workspace, ...prev]);
      setNewName("");
      setShowNewInput(false);
      setActiveWorkspaceId(workspace.id);
      onWorkspaceChange(workspace.id, workspace.name);
    } catch (error) {
      console.error("Failed to create workspace:", error);
    }
  };

  const handleLoad = async (id: string) => {
    try {
      setLoading(true);
      const data = await workspaceApi.loadWorkspace(id);
      if (data.scene) {
        excalidrawAPI.resetScene();
        excalidrawAPI.updateScene({
          elements: data.scene.elements || [],
          appState: (data.scene.appState || {}) as any,
        });
        if (data.scene.files && typeof data.scene.files === "object") {
          const filesArray = Object.values(data.scene.files);
          if (filesArray.length > 0) {
            excalidrawAPI.addFiles(filesArray as any);
          }
        }
      }
      setActiveWorkspaceId(id);
      const ws = workspaces.find((w) => w.id === id);
      onWorkspaceChange(id, ws?.name || null);
      onClose();
    } catch (error) {
      console.error("Failed to load workspace:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!activeWorkspaceId) {
      return;
    }
    try {
      setSaving(true);
      const elements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();

      await workspaceApi.saveWorkspace(activeWorkspaceId, {
        elements: elements as any,
        appState: {
          viewBackgroundColor: appState.viewBackgroundColor,
          zoom: appState.zoom,
          scrollX: appState.scrollX,
          scrollY: appState.scrollY,
          currentItemFontFamily: appState.currentItemFontFamily,
          currentItemFontSize: appState.currentItemFontSize,
          currentItemStrokeColor: appState.currentItemStrokeColor,
          currentItemBackgroundColor: appState.currentItemBackgroundColor,
          currentItemFillStyle: appState.currentItemFillStyle,
          currentItemStrokeWidth: appState.currentItemStrokeWidth,
          currentItemRoughness: appState.currentItemRoughness,
          currentItemOpacity: appState.currentItemOpacity,
          gridSize: appState.gridSize,
          gridStep: appState.gridStep,
          theme: appState.theme,
        },
        files: files || {},
      });

      await loadWorkspaces();
    } catch (error) {
      console.error("Failed to save workspace:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async (id: string) => {
    if (!renameValue.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      await workspaceApi.renameWorkspace(id, renameValue.trim());
      await loadWorkspaces();
      setRenamingId(null);
    } catch (error) {
      console.error("Failed to rename workspace:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this workspace?")) {
      return;
    }
    try {
      await workspaceApi.deleteWorkspace(id);
      if (activeWorkspaceId === id) {
        setActiveWorkspaceId(null);
        onWorkspaceChange(null, null);
      }
      setWorkspaces((prev) => prev.filter((w) => w.id !== id));
    } catch (error) {
      console.error("Failed to delete workspace:", error);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMinutes < 1) {
      return "just now";
    }
    if (diffMinutes < 60) {
      return `${diffMinutes}m ago`;
    }
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    if (diffDays < 7) {
      return `${diffDays}d ago`;
    }
    return date.toLocaleDateString();
  };

  return (
    <div className="workspace-manager-overlay" onClick={onClose}>
      <div
        className="workspace-manager"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="workspace-manager__header">
          <h2>📁 Workspaces</h2>
          <button className="workspace-manager__close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="workspace-manager__actions">
          <button
            className="workspace-manager__btn workspace-manager__btn--primary"
            onClick={() => setShowNewInput(true)}
          >
            + New Workspace
          </button>
          <button
            className="workspace-manager__btn workspace-manager__btn--save"
            disabled={!activeWorkspaceId || saving}
            onClick={handleSave}
          >
            {saving ? "Saving..." : "💾 Save Current"}
          </button>
        </div>

        {showNewInput && (
          <div className="workspace-manager__new-input">
            <input
              ref={newInputRef}
              type="text"
              placeholder="Workspace name..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  handleCreate();
                }
                if (e.key === "Escape") {
                  setShowNewInput(false);
                  setNewName("");
                }
              }}
            />
            <button
              className="workspace-manager__btn workspace-manager__btn--primary"
              onClick={handleCreate}
            >
              Create
            </button>
          </div>
        )}

        <div className="workspace-manager__list">
          {loading && workspaces.length === 0 ? (
            <div className="workspace-manager__loading">Loading...</div>
          ) : workspaces.length === 0 ? (
            <div className="workspace-manager__empty">
              No workspaces yet. Create one to get started!
            </div>
          ) : (
            workspaces.map((workspace) => (
              <div
                key={workspace.id}
                className={`workspace-item ${
                  activeWorkspaceId === workspace.id
                    ? "workspace-item--active"
                    : ""
                }`}
                onClick={() => handleLoad(workspace.id)}
              >
                <div className="workspace-item__info">
                  {renamingId === workspace.id ? (
                    <input
                      ref={renameInputRef}
                      className="workspace-item__rename-input"
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          handleRename(workspace.id);
                        }
                        if (e.key === "Escape") {
                          setRenamingId(null);
                        }
                      }}
                      onBlur={() => handleRename(workspace.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                  ) : (
                    <>
                      <div className="workspace-item__name">
                        {workspace.name}
                      </div>
                      <div className="workspace-item__date">
                        {formatDate(workspace.updatedAt)}
                      </div>
                    </>
                  )}
                </div>
                <div className="workspace-item__actions">
                  <button
                    className="workspace-item__btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRenamingId(workspace.id);
                      setRenameValue(workspace.name);
                    }}
                  >
                    ✏️
                  </button>
                  <button
                    className="workspace-item__btn workspace-item__btn--delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(workspace.id);
                    }}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
