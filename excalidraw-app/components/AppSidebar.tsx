import React, { useState } from "react";
import { DefaultSidebar, Sidebar } from "@excalidraw/excalidraw";
import {
  messageCircleIcon,
  presentationIcon,
} from "@excalidraw/excalidraw/components/icons";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { CommentsPanel } from "./Comments/CommentsPanel";
import { PresentationPanel } from "./Presentation/PresentationPanel";
import { WorkspaceBar } from "./Workspaces/WorkspaceBar";

import "./AppSidebar.scss";

import type {
  CommentStatusFilter,
  CommentThreadItem,
} from "../data/commentsApi";
import type { PresentationSlide } from "../hooks/usePresentationDeck";
import type { WorkspaceBarProps } from "./Workspaces/WorkspaceBar";

interface AppSidebarProps {
  excalidrawAPI: ExcalidrawImperativeAPI | null;
  activeWorkspaceId: string | null;
  isAuthenticated: boolean;
  presentationOrder: string[];
  onPresentationOrderChange: (order: string[]) => void;
  onStartPresentation: (
    slides: PresentationSlide[],
    startIndex: number,
  ) => void;
  comments: {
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
  };
  onOpenWorkspaces: () => void;
  onOpenAuth: () => void;
  workspaceBar: WorkspaceBarProps | null;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  excalidrawAPI,
  activeWorkspaceId,
  isAuthenticated,
  presentationOrder,
  onPresentationOrderChange,
  onStartPresentation,
  comments,
  onOpenWorkspaces,
  onOpenAuth,
  workspaceBar,
}) => {
  const [isDocked, setIsDocked] = useState(true);

  return (
    <DefaultSidebar docked={isDocked} onDock={setIsDocked}>
      <DefaultSidebar.TabTriggers>
        <Sidebar.TabTrigger tab="comments" title="Comments">
          {messageCircleIcon}
        </Sidebar.TabTrigger>
        <Sidebar.TabTrigger tab="presentation" title="Presentation">
          {presentationIcon}
        </Sidebar.TabTrigger>
      </DefaultSidebar.TabTriggers>
      <Sidebar.Tab tab="comments" className="px-3">
        <CommentsPanel
          workspaceId={activeWorkspaceId}
          isAuthenticated={isAuthenticated}
          threads={comments.threads}
          statusFilter={comments.statusFilter}
          showPins={comments.showPins}
          placingComment={comments.placingComment}
          activeThreadId={comments.activeThreadId}
          loading={comments.loading}
          error={comments.error}
          onStatusFilterChange={comments.onStatusFilterChange}
          onToggleShowPins={comments.onToggleShowPins}
          onTogglePlacing={comments.onTogglePlacing}
          onSelectThread={comments.onSelectThread}
          onToggleResolve={comments.onToggleResolve}
          onOpenWorkspaces={onOpenWorkspaces}
          onOpenAuth={onOpenAuth}
        />
      </Sidebar.Tab>
      <Sidebar.Tab tab="presentation" className="px-3">
        <PresentationPanel
          excalidrawAPI={excalidrawAPI}
          presentationOrder={presentationOrder}
          onOrderChange={onPresentationOrderChange}
          onStartPresentation={onStartPresentation}
        />
      </Sidebar.Tab>
      {workspaceBar && <WorkspaceBar {...workspaceBar} />}
    </DefaultSidebar>
  );
};
