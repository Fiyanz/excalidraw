import React from "react";

import "./WorkspaceBar.scss";

interface WorkspaceBarProps {
  workspaceName: string | null;
  onOpen: () => void;
  onSave: () => void;
  saving: boolean;
}

export const WorkspaceBar: React.FC<WorkspaceBarProps> = ({
  workspaceName,
  onOpen,
  onSave,
  saving,
}) => {
  return (
    <div className="workspace-bar">
      <button
        className="workspace-bar__name"
        onClick={onOpen}
        title="Open Workspaces (Ctrl+Shift+W)"
      >
        <span className="workspace-bar__icon">📁</span>
        <span className="workspace-bar__label">
          {workspaceName || "No workspace"}
        </span>
        <span className="workspace-bar__chevron">▾</span>
      </button>
      {workspaceName && (
        <button
          className="workspace-bar__save"
          onClick={onSave}
          disabled={saving}
          title="Save workspace (Ctrl+Shift+S)"
        >
          {saving ? "⏳" : "💾"}
        </button>
      )}
    </div>
  );
};
