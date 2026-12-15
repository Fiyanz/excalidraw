import React from "react";

import { WORKSPACE_SHORTCUTS } from "../../data/workspaceShortcuts";
import {
  FolderIcon,
  HistoryIcon,
  LinkIcon,
  LoaderIcon,
  SaveIcon,
} from "../icons";

import "./WorkspaceBar.scss";

import type { WorkspaceSaveStatus } from "../../hooks/useWorkspaceAutoSave";

export interface WorkspaceBarProps {
  workspaceName: string | null;
  saveStatus: WorkspaceSaveStatus;
  onOpenExplorer: () => void;
  onQuickSave: () => void;
  onOpenHistory: () => void;
  onOpenShare: () => void;
}

function getStatusLabel(status: WorkspaceSaveStatus): string {
  switch (status) {
    case "saving":
      return "Saving...";
    case "saved":
      return "Saved";
    case "unsaved":
      return "Unsaved";
    case "error":
      return "Save failed";
    default:
      return "Local";
  }
}

export const WorkspaceBar: React.FC<WorkspaceBarProps> = ({
  workspaceName,
  saveStatus,
  onOpenExplorer,
  onQuickSave,
  onOpenHistory,
  onOpenShare,
}) => {
  return (
    <div className="workspace-bar">
      <button
        type="button"
        className="workspace-bar__name"
        onClick={onOpenExplorer}
        title={`Switch or manage workspaces (${WORKSPACE_SHORTCUTS.open})`}
      >
        <span className="workspace-bar__icon">{FolderIcon}</span>
        <span className="workspace-bar__label">
          {workspaceName || "Local Canvas"}
        </span>
        <span className={`workspace-bar__status is-${saveStatus}`}>
          {getStatusLabel(saveStatus)}
        </span>
      </button>

      <button
        type="button"
        className="workspace-bar__action"
        onClick={onQuickSave}
        disabled={saveStatus === "saving"}
        title={
          workspaceName
            ? `Save workspace to cloud (${WORKSPACE_SHORTCUTS.save})`
            : `Save canvas to Cloud Workspace (${WORKSPACE_SHORTCUTS.save})`
        }
        aria-label={
          workspaceName
            ? "Save workspace to cloud"
            : "Save canvas to Cloud Workspace"
        }
      >
        {saveStatus === "saving" ? LoaderIcon : SaveIcon}
      </button>

      {workspaceName && (
        <>
          <button
            type="button"
            className="workspace-bar__action"
            onClick={onOpenHistory}
            title={`Version history (${WORKSPACE_SHORTCUTS.history})`}
            aria-label="Version history"
          >
            {HistoryIcon}
          </button>
          <button
            type="button"
            className="workspace-bar__action"
            onClick={onOpenShare}
            title="Share workspace link"
            aria-label="Share workspace link"
          >
            {LinkIcon}
          </button>
        </>
      )}
    </div>
  );
};
