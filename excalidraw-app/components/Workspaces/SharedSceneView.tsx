import React, { useEffect, useRef, useState } from "react";
import { Excalidraw } from "@excalidraw/excalidraw";

import { useAuth } from "../../auth/AuthContext";
import { AuthDialog } from "../../auth/AuthDialog";
import { storedFilesToBinaryFiles } from "../../data/sceneThumbnail";
import { workspaceApi } from "../../data/workspaceApi";

import "./SharedSceneView.scss";

import type { SharedWorkspaceDetail } from "../../data/workspaceApi";

interface SharedSceneViewProps {
  token: string;
}

export const SharedSceneView: React.FC<SharedSceneViewProps> = ({ token }) => {
  const { user, openAuthModal } = useAuth();
  const [shared, setShared] = useState<SharedWorkspaceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    workspaceApi
      .getSharedWorkspace(token)
      .then((data) => {
        if (active) {
          setShared(data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "This shared link is invalid or no longer public.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [token]);

  const navigateTo = (path: string) => {
    const win = containerRef.current?.ownerDocument.defaultView ?? window;
    win.location.assign(path);
  };

  const handleDuplicate = async () => {
    if (!user) {
      openAuthModal();
      return;
    }
    setDuplicating(true);
    try {
      const copied = await workspaceApi.duplicateSharedWorkspace(token);
      navigateTo(`/w/${copied.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to duplicate workspace.",
      );
    } finally {
      setDuplicating(false);
    }
  };

  if (loading) {
    return (
      <div className="shared-scene__state" ref={containerRef}>
        Loading shared drawing...
      </div>
    );
  }

  if (error || !shared) {
    return (
      <div className="shared-scene__state" ref={containerRef}>
        <h2>Unavailable</h2>
        <p>{error || "Shared drawing not found."}</p>
        <button type="button" onClick={() => navigateTo("/")}>
          Open Excalidraw Editor
        </button>
      </div>
    );
  }

  return (
    <div className="shared-scene" ref={containerRef}>
      <header className="shared-scene__banner">
        <div className="shared-scene__title">
          <strong>{shared.name}</strong>
          <span>Read-only shared view</span>
        </div>
        <div className="shared-scene__actions">
          <button
            type="button"
            className="shared-scene__btn shared-scene__btn--primary"
            onClick={handleDuplicate}
            disabled={duplicating}
          >
            {duplicating ? "Duplicating..." : "Duplicate to My Workspace"}
          </button>
          <button
            type="button"
            className="shared-scene__btn"
            onClick={() => navigateTo("/")}
          >
            Open Editor
          </button>
        </div>
      </header>
      <div className="shared-scene__canvas">
        <Excalidraw
          viewModeEnabled={true}
          initialData={{
            elements: shared.scene.elements as any,
            appState: shared.scene.appState as any,
            files: storedFilesToBinaryFiles(shared.files),
          }}
        />
      </div>
      <AuthDialog />
    </div>
  );
};
