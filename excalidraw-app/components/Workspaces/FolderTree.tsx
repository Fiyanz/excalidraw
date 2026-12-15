import React, { useState } from "react";

import {
  AllDrawingsIcon,
  EditIcon,
  FileIcon,
  FolderIcon,
  PlusIcon,
  TrashIcon,
} from "../icons";

import type { FolderItem } from "../../data/workspaceApi";

export type SpecialFolderFilter = "all" | "uncategorized" | "trash";
export type ActiveFolderSelection = SpecialFolderFilter | string;

interface FolderTreeProps {
  folders: FolderItem[];
  selected: ActiveFolderSelection;
  onSelect: (selection: ActiveFolderSelection) => void;
  onCreateFolder: (name: string, parentId?: string | null) => Promise<void>;
  onRenameFolder: (id: string, name: string) => Promise<void>;
  onDeleteFolder: (id: string) => Promise<void>;
}

export const FolderTree: React.FC<FolderTreeProps> = ({
  folders,
  selected,
  onSelect,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}) => {
  const [newFolderName, setNewFolderName] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed || creating) {
      return;
    }
    setCreating(true);
    try {
      await onCreateFolder(trimmed, null);
      setNewFolderName("");
    } finally {
      setCreating(false);
    }
  };

  const commitRename = async (id: string) => {
    const trimmed = editingName.trim();
    setEditingId(null);
    if (!trimmed) {
      return;
    }
    await onRenameFolder(id, trimmed);
  };

  const renderFolderBranch = (parentId: string | null, depth: number) => {
    const children = folders.filter((f) => f.parentId === parentId);
    return children.map((folder) => (
      <div key={folder.id}>
        <div
          className={`ws-folder-item ${
            selected === folder.id ? "is-active" : ""
          }`}
          style={{ paddingLeft: `${12 + depth * 14}px` }}
          onClick={() => onSelect(folder.id)}
        >
          <span className="ws-folder-item__icon">{FolderIcon}</span>
          {editingId === folder.id ? (
            <input
              type="text"
              className="ws-folder-item__edit"
              value={editingName}
              autoFocus
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setEditingName(e.target.value)}
              onBlur={() => commitRename(folder.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  commitRename(folder.id);
                } else if (e.key === "Escape") {
                  setEditingId(null);
                }
              }}
            />
          ) : (
            <span className="ws-folder-item__label">{folder.name}</span>
          )}
          <div
            className="ws-folder-item__actions"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              title="Rename folder"
              aria-label="Rename folder"
              onClick={() => {
                setEditingId(folder.id);
                setEditingName(folder.name);
              }}
            >
              {EditIcon}
            </button>
            <button
              type="button"
              title="Delete folder"
              aria-label="Delete folder"
              className="is-danger"
              onClick={() => onDeleteFolder(folder.id)}
            >
              {TrashIcon}
            </button>
          </div>
        </div>
        {renderFolderBranch(folder.id, depth + 1)}
      </div>
    ));
  };

  return (
    <aside className="ws-explorer__sidebar">
      <div className="ws-folder-section">
        <button
          type="button"
          className={`ws-folder-item ${selected === "all" ? "is-active" : ""}`}
          onClick={() => onSelect("all")}
        >
          <span className="ws-folder-item__icon">{AllDrawingsIcon}</span>
          <span className="ws-folder-item__label">All Drawings</span>
        </button>
        <button
          type="button"
          className={`ws-folder-item ${
            selected === "uncategorized" ? "is-active" : ""
          }`}
          onClick={() => onSelect("uncategorized")}
        >
          <span className="ws-folder-item__icon">{FileIcon}</span>
          <span className="ws-folder-item__label">Uncategorized</span>
        </button>
      </div>

      <div className="ws-folder-heading">Folders</div>

      <form className="ws-folder-create" onSubmit={handleCreate}>
        <input
          type="text"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          placeholder="New folder..."
          disabled={creating}
        />
        <button
          type="submit"
          title="Create folder"
          aria-label="Create folder"
          disabled={creating || !newFolderName.trim()}
        >
          {PlusIcon}
        </button>
      </form>

      <div className="ws-folder-list">{renderFolderBranch(null, 0)}</div>

      <div className="ws-folder-footer">
        <button
          type="button"
          className={`ws-folder-item ${
            selected === "trash" ? "is-active" : ""
          }`}
          onClick={() => onSelect("trash")}
        >
          <span className="ws-folder-item__icon">{TrashIcon}</span>
          <span className="ws-folder-item__label">Trash</span>
        </button>
      </div>
    </aside>
  );
};
