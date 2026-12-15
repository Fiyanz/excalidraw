import React, { useCallback, useEffect, useState } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";

import type {
  BinaryFiles,
  ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";

import {
  extractPersistedAppState,
  generateSceneThumbnail,
} from "../../data/sceneThumbnail";
import { versionsApi } from "../../data/versionsApi";
import { RestoreIcon, TrashIcon } from "../icons";

import "./VersionHistoryDialog.scss";

import type {
  WorkspaceVersionDetail,
  WorkspaceVersionSummary,
} from "../../data/versionsApi";

interface VersionHistoryDialogProps {
  workspaceId: string;
  excalidrawAPI: ExcalidrawImperativeAPI;
  onClose: () => void;
  onRestored: () => Promise<void>;
}

export const VersionHistoryDialog: React.FC<VersionHistoryDialogProps> = ({
  workspaceId,
  excalidrawAPI,
  onClose,
  onRestored,
}) => {
  const [versions, setVersions] = useState<WorkspaceVersionSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] =
    useState<WorkspaceVersionDetail | null>(null);
  const [snapshotLabel, setSnapshotLabel] = useState("");
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await versionsApi.list(workspaceId);
      setVersions(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load version history.",
      );
    } finally {
      setLoading(false);
    }
  }, [selectedId, workspaceId]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }
    let active = true;
    setPreviewLoading(true);
    versionsApi
      .getVersion(workspaceId, selectedId)
      .then((detail) => {
        if (active) {
          setSelectedDetail(detail);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load version preview.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setPreviewLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedId, workspaceId]);

  const handleSaveSnapshot = async (e: React.FormEvent) => {
    e.preventDefault();
    const label = snapshotLabel.trim();
    if (!label || busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const thumbnail = await generateSceneThumbnail(excalidrawAPI);
      const created = await versionsApi.createSnapshot(workspaceId, {
        label,
        elements: excalidrawAPI.getSceneElements() as unknown[],
        appState: extractPersistedAppState(excalidrawAPI.getAppState()),
        thumbnail,
      });
      setSnapshotLabel("");
      setVersions((prev) => [created, ...prev]);
      setSelectedId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save snapshot.");
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedDetail || busy) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await versionsApi.restoreVersion(workspaceId, selectedDetail.id);
      await onRestored();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to restore version.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (versionId: string) => {
    setBusy(true);
    try {
      await versionsApi.deleteVersion(workspaceId, versionId);
      setVersions((prev) => prev.filter((v) => v.id !== versionId));
      if (selectedId === versionId) {
        setSelectedId(null);
        setSelectedDetail(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete snapshot.",
      );
    } finally {
      setBusy(false);
    }
  };

  const currentFiles: BinaryFiles = excalidrawAPI.getFiles();

  return (
    <Dialog
      onCloseRequest={onClose}
      title="Version History"
      size="wide"
      className="version-history-dialog"
    >
      <div className="version-history" data-prevent-excalidraw-shortcuts="true">
        <div className="version-history__sidebar">
          <form
            className="version-history__create"
            onSubmit={handleSaveSnapshot}
          >
            <input
              type="text"
              value={snapshotLabel}
              onChange={(e) => setSnapshotLabel(e.target.value)}
              placeholder="Snapshot name..."
              disabled={busy}
            />
            <button type="submit" disabled={busy || !snapshotLabel.trim()}>
              Save
            </button>
          </form>

          {error && <div className="version-history__error">{error}</div>}

          <div className="version-history__list">
            {loading ? (
              <div className="version-history__empty">Loading versions...</div>
            ) : versions.length === 0 ? (
              <div className="version-history__empty">
                No snapshots yet. Auto-snapshots are created every 10 minutes of
                editing, or save one above.
              </div>
            ) : (
              versions.map((ver) => (
                <div
                  key={ver.id}
                  className={`version-history__item ${
                    ver.id === selectedId ? "is-active" : ""
                  }`}
                  onClick={() => setSelectedId(ver.id)}
                >
                  <div className="version-history__item-top">
                    <strong>
                      v{ver.versionNumber}{" "}
                      {ver.label ? `• ${ver.label}` : "(Auto-save)"}
                    </strong>
                    <button
                      type="button"
                      title="Delete snapshot"
                      aria-label="Delete snapshot"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(ver.id);
                      }}
                    >
                      {TrashIcon}
                    </button>
                  </div>
                  <div className="version-history__item-meta">
                    <span>{ver.elementCount} items</span>
                    <span>{new Date(ver.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="version-history__preview">
          {previewLoading ? (
            <div className="version-history__empty">Loading preview...</div>
          ) : selectedDetail ? (
            <>
              <div className="version-history__preview-bar">
                <div>
                  <strong>
                    v{selectedDetail.versionNumber}{" "}
                    {selectedDetail.label || "(Auto-save)"}
                  </strong>
                  <span>
                    {new Date(selectedDetail.createdAt).toLocaleString()} •{" "}
                    {selectedDetail.elementCount} elements
                  </span>
                </div>
                <button
                  type="button"
                  className="version-history__restore"
                  disabled={busy}
                  onClick={handleRestore}
                >
                  {RestoreIcon}
                  <span>{busy ? "Restoring..." : "Restore This Version"}</span>
                </button>
              </div>
              <div className="version-history__canvas">
                <Excalidraw
                  key={selectedDetail.id}
                  viewModeEnabled={true}
                  zenModeEnabled={true}
                  initialData={{
                    elements: selectedDetail.sceneData.elements as any,
                    appState: selectedDetail.sceneData.appState as any,
                    files: currentFiles,
                  }}
                />
              </div>
            </>
          ) : (
            <div className="version-history__empty">
              Select a snapshot from the timeline to preview it.
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
};
