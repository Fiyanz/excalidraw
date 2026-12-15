import React, { useRef, useState } from "react";

import { Dialog } from "@excalidraw/excalidraw/components/Dialog";

import { workspaceApi } from "../../data/workspaceApi";

import "./ShareWorkspaceDialog.scss";

import type { WorkspaceSummary } from "../../data/workspaceApi";

interface ShareWorkspaceDialogProps {
  workspace: WorkspaceSummary;
  onClose: () => void;
  onUpdated: (updated: WorkspaceSummary) => void;
}

export const ShareWorkspaceDialog: React.FC<ShareWorkspaceDialogProps> = ({
  workspace,
  onClose,
  onUpdated,
}) => {
  const [current, setCurrent] = useState(workspace);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const origin =
    containerRef.current?.ownerDocument.defaultView?.location.origin ??
    (typeof window !== "undefined" ? window.location.origin : "");

  const shareUrl = current.shareToken
    ? `${origin}/share/${current.shareToken}`
    : "";

  const handleTogglePublic = async (isPublic: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await workspaceApi.updateWorkspaceMeta(current.id, {
        isPublic,
      });
      setCurrent(updated);
      onUpdated(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update share settings.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRegenerate = async () => {
    setBusy(true);
    setError(null);
    try {
      const updated = await workspaceApi.updateWorkspaceMeta(current.id, {
        isPublic: true,
        regenerateShareToken: true,
      });
      setCurrent(updated);
      onUpdated(updated);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to regenerate link.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    const nav =
      containerRef.current?.ownerDocument.defaultView?.navigator ?? navigator;
    if (!shareUrl || !nav.clipboard) {
      return;
    }
    await nav.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog
      onCloseRequest={onClose}
      title={`Share "${current.name}"`}
      size="small"
    >
      <div
        className="share-ws-dialog"
        ref={containerRef}
        data-prevent-excalidraw-shortcuts="true"
      >
        <label className="share-ws-dialog__toggle">
          <input
            type="checkbox"
            checked={current.isPublic}
            disabled={busy}
            onChange={(e) => handleTogglePublic(e.target.checked)}
          />
          <div>
            <div className="share-ws-dialog__title">
              Enable public read-only link
            </div>
            <div className="share-ws-dialog__desc">
              Anyone with the link can view and duplicate a copy into their own
              workspace.
            </div>
          </div>
        </label>

        {error && <div className="share-ws-dialog__error">{error}</div>}

        {current.isPublic && shareUrl && (
          <div className="share-ws-dialog__link-box">
            <input type="text" readOnly value={shareUrl} />
            <button type="button" onClick={handleCopy}>
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>
        )}

        {current.isPublic && (
          <div className="share-ws-dialog__footer">
            <button
              type="button"
              className="share-ws-dialog__regen"
              disabled={busy}
              onClick={handleRegenerate}
            >
              Regenerate link
            </button>
          </div>
        )}
      </div>
    </Dialog>
  );
};
