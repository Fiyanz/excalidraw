import React, { useState } from "react";

import { CheckIcon, CloseIcon, TrashIcon } from "../icons";

import type { CommentThreadItem } from "../../data/commentsApi";

interface CommentThreadPopoverProps {
  thread: CommentThreadItem;
  position: { x: number; y: number };
  currentUserId: string | null;
  onClose: () => void;
  onReply: (parentId: string, body: string) => Promise<void>;
  onToggleResolve: (commentId: string, resolved: boolean) => Promise<void>;
  onEdit: (commentId: string, body: string) => Promise<void>;
  onDelete: (commentId: string) => Promise<void>;
}

export const CommentThreadPopover: React.FC<CommentThreadPopoverProps> = ({
  thread,
  position,
  currentUserId,
  onClose,
  onReply,
  onToggleResolve,
  onEdit,
  onDelete,
}) => {
  const [replyText, setReplyText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = replyText.trim();
    if (!trimmed || submitting) {
      return;
    }
    setSubmitting(true);
    try {
      await onReply(thread.id, trimmed);
      setReplyText("");
    } finally {
      setSubmitting(false);
    }
  };

  const commitEdit = async (id: string) => {
    const trimmed = editingBody.trim();
    setEditingId(null);
    if (!trimmed) {
      return;
    }
    await onEdit(id, trimmed);
  };

  return (
    <div
      className="comment-popover"
      data-prevent-excalidraw-shortcuts="true"
      style={{ left: position.x + 18, top: position.y - 12 }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="comment-popover__header">
        <button
          type="button"
          className={`comment-popover__resolve ${
            thread.resolved ? "is-resolved" : ""
          }`}
          onClick={() => onToggleResolve(thread.id, !thread.resolved)}
        >
          {CheckIcon}
          <span>{thread.resolved ? "Reopen" : "Resolve"}</span>
        </button>
        <div className="comment-popover__header-actions">
          <button
            type="button"
            title="Delete thread"
            aria-label="Delete thread"
            onClick={() => onDelete(thread.id)}
          >
            {TrashIcon}
          </button>
          <button
            type="button"
            title="Close"
            aria-label="Close"
            onClick={onClose}
          >
            {CloseIcon}
          </button>
        </div>
      </div>

      <div className="comment-popover__messages">
        <div className="comment-popover__msg">
          <div className="comment-popover__msg-meta">
            <strong>{thread.authorName}</strong>
            <span>{new Date(thread.createdAt).toLocaleString()}</span>
          </div>
          {editingId === thread.id ? (
            <div className="comment-popover__edit">
              <textarea
                value={editingBody}
                onChange={(e) => setEditingBody(e.target.value)}
                rows={2}
              />
              <button type="button" onClick={() => commitEdit(thread.id)}>
                Save
              </button>
            </div>
          ) : (
            <p className="comment-popover__msg-body">{thread.body}</p>
          )}
          {currentUserId === thread.authorId && editingId !== thread.id && (
            <button
              type="button"
              className="comment-popover__link"
              onClick={() => {
                setEditingId(thread.id);
                setEditingBody(thread.body);
              }}
            >
              Edit
            </button>
          )}
        </div>

        {thread.replies.map((reply) => (
          <div key={reply.id} className="comment-popover__msg is-reply">
            <div className="comment-popover__msg-meta">
              <strong>{reply.authorName}</strong>
              <span>{new Date(reply.createdAt).toLocaleString()}</span>
            </div>
            {editingId === reply.id ? (
              <div className="comment-popover__edit">
                <textarea
                  value={editingBody}
                  onChange={(e) => setEditingBody(e.target.value)}
                  rows={2}
                />
                <button type="button" onClick={() => commitEdit(reply.id)}>
                  Save
                </button>
              </div>
            ) : (
              <p className="comment-popover__msg-body">{reply.body}</p>
            )}
            <div className="comment-popover__reply-actions">
              {currentUserId === reply.authorId && editingId !== reply.id && (
                <button
                  type="button"
                  className="comment-popover__link"
                  onClick={() => {
                    setEditingId(reply.id);
                    setEditingBody(reply.body);
                  }}
                >
                  Edit
                </button>
              )}
              <button
                type="button"
                className="comment-popover__link is-danger"
                onClick={() => onDelete(reply.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      <form className="comment-popover__form" onSubmit={handleReplySubmit}>
        <input
          type="text"
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder="Reply..."
          disabled={submitting}
        />
        <button type="submit" disabled={submitting || !replyText.trim()}>
          Send
        </button>
      </form>
    </div>
  );
};
