import React, { useEffect, useState } from "react";
import {
  sceneCoordsToViewportCoords,
  viewportCoordsToSceneCoords,
} from "@excalidraw/common";
import { getNonDeletedElements } from "@excalidraw/excalidraw";

import type {
  ExcalidrawImperativeAPI,
  Zoom,
} from "@excalidraw/excalidraw/types";

import { CommentThreadPopover } from "./CommentThreadPopover";

import "./Comments.scss";

import type { CommentThreadItem } from "../../data/commentsApi";

interface CommentPinsOverlayProps {
  excalidrawAPI: ExcalidrawImperativeAPI;
  threads: CommentThreadItem[];
  showPins: boolean;
  placingComment: boolean;
  activeThreadId: string | null;
  draftPin: { sceneX: number; sceneY: number; elementId: string | null } | null;
  currentUserId: string | null;
  onSetDraftPin: (
    pin: { sceneX: number; sceneY: number; elementId: string | null } | null,
  ) => void;
  onCancelPlacement: () => void;
  onSelectThread: (threadId: string | null) => void;
  onCreateThread: (input: {
    body: string;
    sceneX: number;
    sceneY: number;
    elementId?: string | null;
  }) => Promise<void>;
  onReply: (parentId: string, body: string) => Promise<void>;
  onToggleResolve: (commentId: string, resolved: boolean) => Promise<void>;
  onEdit: (commentId: string, body: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
}

function findElementIdAtPoint(
  excalidrawAPI: ExcalidrawImperativeAPI,
  sceneX: number,
  sceneY: number,
): string | null {
  const elements = getNonDeletedElements(excalidrawAPI.getSceneElements());
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (
      sceneX >= el.x &&
      sceneX <= el.x + el.width &&
      sceneY >= el.y &&
      sceneY <= el.y + el.height
    ) {
      return el.id;
    }
  }
  return null;
}

export const CommentPinsOverlay: React.FC<CommentPinsOverlayProps> = ({
  excalidrawAPI,
  threads,
  showPins,
  placingComment,
  activeThreadId,
  draftPin,
  currentUserId,
  onSetDraftPin,
  onCancelPlacement,
  onSelectThread,
  onCreateThread,
  onReply,
  onToggleResolve,
  onEdit,
  onDelete,
}) => {
  const [draftBody, setDraftBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [viewport, setViewport] = useState<{
    zoom: Zoom;
    offsetLeft: number;
    offsetTop: number;
    scrollX: number;
    scrollY: number;
  }>(() => {
    const initialState = excalidrawAPI.getAppState();
    return {
      zoom: initialState.zoom,
      offsetLeft: initialState.offsetLeft,
      offsetTop: initialState.offsetTop,
      scrollX: initialState.scrollX,
      scrollY: initialState.scrollY,
    };
  });

  useEffect(() => {
    return excalidrawAPI.onScrollChange((scrollX, scrollY, zoom) => {
      const latest = excalidrawAPI.getAppState();
      setViewport({
        zoom,
        offsetLeft: latest.offsetLeft,
        offsetTop: latest.offsetTop,
        scrollX,
        scrollY,
      });
    });
  }, [excalidrawAPI]);

  const viewportArgs = viewport;

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!placingComment) {
      return;
    }
    const coords = viewportCoordsToSceneCoords(
      { clientX: e.clientX, clientY: e.clientY },
      viewportArgs,
    );
    const elementId = findElementIdAtPoint(excalidrawAPI, coords.x, coords.y);
    onSetDraftPin({
      sceneX: coords.x,
      sceneY: coords.y,
      elementId,
    });
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftBody.trim();
    if (!draftPin || !trimmed || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      await onCreateThread({
        body: trimmed,
        sceneX: draftPin.sceneX,
        sceneY: draftPin.sceneY,
        elementId: draftPin.elementId,
      });
      setDraftBody("");
    } finally {
      setSubmitting(false);
    }
  };

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;
  const activePos = activeThread
    ? sceneCoordsToViewportCoords(
        { sceneX: activeThread.sceneX, sceneY: activeThread.sceneY },
        viewportArgs,
      )
    : null;

  const draftPos = draftPin
    ? sceneCoordsToViewportCoords(
        { sceneX: draftPin.sceneX, sceneY: draftPin.sceneY },
        viewportArgs,
      )
    : null;

  return (
    <div
      className={`comment-pins-overlay ${placingComment ? "is-placing" : ""}`}
      onClick={handleCanvasClick}
    >
      {placingComment && !draftPin && (
        <div className="comment-pins-overlay__hint">
          Click anywhere on canvas to place comment •{" "}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCancelPlacement();
            }}
          >
            Cancel
          </button>
        </div>
      )}

      {showPins &&
        threads.map((thread) => {
          const pos = sceneCoordsToViewportCoords(
            { sceneX: thread.sceneX, sceneY: thread.sceneY },
            viewportArgs,
          );
          const initials = thread.authorName.slice(0, 2).toUpperCase();
          return (
            <button
              key={thread.id}
              type="button"
              className={`comment-pin ${
                thread.id === activeThreadId ? "is-active" : ""
              } ${thread.resolved ? "is-resolved" : ""}`}
              style={{ left: pos.x, top: pos.y }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectThread(thread.id === activeThreadId ? null : thread.id);
              }}
              title={`${thread.authorName}: ${thread.body}`}
            >
              <span>{initials}</span>
              {thread.replies.length > 0 && (
                <small>{thread.replies.length + 1}</small>
              )}
            </button>
          );
        })}

      {activeThread && activePos && (
        <CommentThreadPopover
          thread={activeThread}
          position={activePos}
          currentUserId={currentUserId}
          onClose={() => onSelectThread(null)}
          onReply={onReply}
          onToggleResolve={onToggleResolve}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      )}

      {draftPin && draftPos && (
        <form
          className="comment-draft-popover"
          data-prevent-excalidraw-shortcuts="true"
          style={{ left: draftPos.x + 14, top: draftPos.y - 10 }}
          onClick={(e) => e.stopPropagation()}
          onSubmit={handleCreateSubmit}
        >
          <textarea
            value={draftBody}
            onChange={(e) => setDraftBody(e.target.value)}
            placeholder="Write a comment..."
            autoFocus
            rows={3}
            disabled={submitting}
          />
          <div className="comment-draft-popover__actions">
            <button
              type="button"
              onClick={() => {
                setDraftBody("");
                onSetDraftPin(null);
                onCancelPlacement();
              }}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting || !draftBody.trim()}>
              {submitting ? "Posting..." : "Post"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
