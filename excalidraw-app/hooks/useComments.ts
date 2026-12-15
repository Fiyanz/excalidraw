import { useCallback, useEffect, useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { commentsApi } from "../data/commentsApi";

import type {
  CommentStatusFilter,
  CommentThreadItem,
} from "../data/commentsApi";

interface UseCommentsOptions {
  workspaceId: string | null;
  isAuthenticated: boolean;
  excalidrawAPI: ExcalidrawImperativeAPI | null;
}

export function useComments({
  workspaceId,
  isAuthenticated,
  excalidrawAPI,
}: UseCommentsOptions) {
  const [threads, setThreads] = useState<CommentThreadItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<CommentStatusFilter>("open");
  const [showPins, setShowPins] = useState(true);
  const [placingComment, setPlacingComment] = useState(false);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [draftPin, setDraftPin] = useState<{
    sceneX: number;
    sceneY: number;
    elementId: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshComments = useCallback(async () => {
    if (!workspaceId || !isAuthenticated) {
      setThreads([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const items = await commentsApi.list(workspaceId, statusFilter);
      setThreads(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load comments.");
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, statusFilter, workspaceId]);

  useEffect(() => {
    refreshComments();
  }, [refreshComments]);

  const createThread = useCallback(
    async (input: {
      body: string;
      sceneX: number;
      sceneY: number;
      elementId?: string | null;
    }) => {
      if (!workspaceId) {
        return;
      }
      const created = await commentsApi.create(workspaceId, input);
      setDraftPin(null);
      setPlacingComment(false);
      await refreshComments();
      setActiveThreadId(created.id);
    },
    [refreshComments, workspaceId],
  );

  const replyToThread = useCallback(
    async (parentId: string, body: string) => {
      if (!workspaceId) {
        return;
      }
      await commentsApi.create(workspaceId, { parentId, body });
      await refreshComments();
    },
    [refreshComments, workspaceId],
  );

  const toggleResolve = useCallback(
    async (commentId: string, resolved: boolean) => {
      if (!workspaceId) {
        return;
      }
      await commentsApi.update(workspaceId, commentId, { resolved });
      await refreshComments();
    },
    [refreshComments, workspaceId],
  );

  const editComment = useCallback(
    async (commentId: string, body: string) => {
      if (!workspaceId) {
        return;
      }
      await commentsApi.update(workspaceId, commentId, { body });
      await refreshComments();
    },
    [refreshComments, workspaceId],
  );

  const deleteComment = useCallback(
    async (commentId: string) => {
      if (!workspaceId) {
        return;
      }
      await commentsApi.remove(workspaceId, commentId);
      if (activeThreadId === commentId) {
        setActiveThreadId(null);
      }
      await refreshComments();
    },
    [activeThreadId, refreshComments, workspaceId],
  );

  const focusThread = useCallback(
    (thread: CommentThreadItem) => {
      setActiveThreadId(thread.id);
      setShowPins(true);
      if (!excalidrawAPI) {
        return;
      }
      excalidrawAPI.setViewport({
        target: {
          x: thread.sceneX - 180,
          y: thread.sceneY - 120,
          width: 360,
          height: 240,
        },
        fit: "none",
        animation: { duration: 240 },
      });
    },
    [excalidrawAPI],
  );

  return {
    threads,
    statusFilter,
    setStatusFilter,
    showPins,
    setShowPins,
    placingComment,
    setPlacingComment,
    activeThreadId,
    setActiveThreadId,
    draftPin,
    setDraftPin,
    loading,
    error,
    createThread,
    replyToThread,
    toggleResolve,
    editComment,
    deleteComment,
    focusThread,
    refreshComments,
  };
}
