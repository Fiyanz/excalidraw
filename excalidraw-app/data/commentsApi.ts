import { apiRequest } from "./httpClient";

export type CommentStatusFilter = "open" | "resolved" | "all";

export interface CommentReplyItem {
  id: string;
  workspaceId: string;
  authorId: string | null;
  authorName: string;
  parentId: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommentThreadItem {
  id: string;
  workspaceId: string;
  authorId: string | null;
  authorName: string;
  sceneX: number;
  sceneY: number;
  elementId: string | null;
  body: string;
  resolved: boolean;
  resolvedAt: string | null;
  resolvedBy: string | null;
  createdAt: string;
  updatedAt: string;
  replies: CommentReplyItem[];
}

export const commentsApi = {
  list(
    workspaceId: string,
    status: CommentStatusFilter = "all",
  ): Promise<CommentThreadItem[]> {
    return apiRequest(
      `/api/workspaces/${workspaceId}/comments?status=${status}`,
    );
  },

  create(
    workspaceId: string,
    input: {
      body: string;
      parentId?: string;
      sceneX?: number;
      sceneY?: number;
      elementId?: string | null;
    },
  ): Promise<CommentThreadItem> {
    return apiRequest(`/api/workspaces/${workspaceId}/comments`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  update(
    workspaceId: string,
    commentId: string,
    patch: { body?: string; resolved?: boolean },
  ): Promise<CommentThreadItem> {
    return apiRequest(`/api/workspaces/${workspaceId}/comments/${commentId}`, {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
  },

  remove(
    workspaceId: string,
    commentId: string,
  ): Promise<{ success: boolean }> {
    return apiRequest(`/api/workspaces/${workspaceId}/comments/${commentId}`, {
      method: "DELETE",
    });
  },
};
