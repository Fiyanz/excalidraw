import React from "react";

import { PinIcon, PlusIcon } from "../icons";

import "./Comments.scss";

import type {
  CommentStatusFilter,
  CommentThreadItem,
} from "../../data/commentsApi";

interface CommentsPanelProps {
  workspaceId: string | null;
  isAuthenticated: boolean;
  threads: CommentThreadItem[];
  statusFilter: CommentStatusFilter;
  showPins: boolean;
  placingComment: boolean;
  activeThreadId: string | null;
  loading: boolean;
  error: string | null;
  onStatusFilterChange: (filter: CommentStatusFilter) => void;
  onToggleShowPins: (show: boolean) => void;
  onTogglePlacing: () => void;
  onSelectThread: (thread: CommentThreadItem) => void;
  onToggleResolve: (commentId: string, resolved: boolean) => Promise<void>;
  onOpenWorkspaces: () => void;
  onOpenAuth: () => void;
}

export const CommentsPanel: React.FC<CommentsPanelProps> = ({
  workspaceId,
  isAuthenticated,
  threads,
  statusFilter,
  showPins,
  placingComment,
  activeThreadId,
  loading,
  error,
  onStatusFilterChange,
  onToggleShowPins,
  onTogglePlacing,
  onSelectThread,
  onToggleResolve,
  onOpenWorkspaces,
  onOpenAuth,
}) => {
  if (!isAuthenticated) {
    return (
      <div className="comments-panel__gate">
        <h4>Cloud Comments</h4>
        <p>
          Sign in and open a cloud workspace to pin comments on your canvas.
        </p>
        <button type="button" onClick={onOpenAuth}>
          Sign In
        </button>
      </div>
    );
  }

  if (!workspaceId) {
    return (
      <div className="comments-panel__gate">
        <h4>Save to Workspace First</h4>
        <p>
          Comments are stored per cloud workspace. Open or create a workspace to
          start commenting.
        </p>
        <button type="button" onClick={onOpenWorkspaces}>
          Open Workspaces
        </button>
      </div>
    );
  }

  return (
    <div className="comments-panel">
      <div className="comments-panel__header">
        <button
          type="button"
          className={`comments-panel__new-btn ${
            placingComment ? "is-active" : ""
          }`}
          onClick={onTogglePlacing}
        >
          {placingComment ? PinIcon : PlusIcon}
          <span>
            {placingComment ? "Click canvas to pin..." : "New Comment"}
          </span>
        </button>
        <label className="comments-panel__pins-toggle">
          <input
            type="checkbox"
            checked={showPins}
            onChange={(e) => onToggleShowPins(e.target.checked)}
          />
          <span>Pins</span>
        </label>
      </div>

      <div className="comments-panel__filters">
        {(["open", "resolved", "all"] as CommentStatusFilter[]).map((tab) => (
          <button
            key={tab}
            type="button"
            className={statusFilter === tab ? "is-active" : ""}
            onClick={() => onStatusFilterChange(tab)}
          >
            {tab[0].toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {error && <div className="comments-panel__error">{error}</div>}

      <div className="comments-panel__list">
        {loading ? (
          <div className="comments-panel__empty">Loading comments...</div>
        ) : threads.length === 0 ? (
          <div className="comments-panel__empty">
            No {statusFilter === "all" ? "" : statusFilter} comments yet.
          </div>
        ) : (
          threads.map((thread) => (
            <div
              key={thread.id}
              className={`comments-panel__item ${
                thread.id === activeThreadId ? "is-active" : ""
              }`}
              onClick={() => onSelectThread(thread)}
            >
              <div className="comments-panel__item-top">
                <strong>{thread.authorName}</strong>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleResolve(thread.id, !thread.resolved);
                  }}
                >
                  {thread.resolved ? "Reopen" : "Resolve"}
                </button>
              </div>
              <p className="comments-panel__item-body">{thread.body}</p>
              <div className="comments-panel__item-meta">
                <span>
                  {thread.replies.length}{" "}
                  {thread.replies.length === 1 ? "reply" : "replies"}
                </span>
                <span>{new Date(thread.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
