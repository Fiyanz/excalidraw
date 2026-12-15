import React, { useCallback, useEffect, useRef, useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import {
  ChevronLeftSingleIcon,
  ChevronRightIcon,
  CloseIcon,
  GridIcon,
  LaserIcon,
} from "../icons";

import "./PresentationPlayer.scss";

import type { PresentationSlide } from "../../hooks/usePresentationDeck";

interface PresentationPlayerProps {
  excalidrawAPI: ExcalidrawImperativeAPI;
  slides: PresentationSlide[];
  initialIndex: number;
  onExit: () => void;
}

export const PresentationPlayer: React.FC<PresentationPlayerProps> = ({
  excalidrawAPI,
  slides,
  initialIndex,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.max(0, Math.min(initialIndex, slides.length - 1)),
  );
  const [gridOpen, setGridOpen] = useState(false);
  const [laserEnabled, setLaserEnabled] = useState(false);
  const [laserPoint, setLaserPoint] = useState<{ x: number; y: number } | null>(
    null,
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const previousAppStateRef = useRef<{
    viewModeEnabled: boolean;
    zenModeEnabled: boolean;
  } | null>(null);

  const navigateToSlide = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, slides.length - 1));
      setCurrentIndex(clamped);
      const targetSlide = slides[clamped];
      if (!targetSlide) {
        return;
      }
      excalidrawAPI.setViewport({
        target: targetSlide.frame,
        fit: "contain",
        lock: { scroll: true, zoom: true },
        animation: { duration: 280 },
      });
    },
    [excalidrawAPI, slides],
  );

  useEffect(() => {
    const currentAppState = excalidrawAPI.getAppState();
    previousAppStateRef.current = {
      viewModeEnabled: currentAppState.viewModeEnabled,
      zenModeEnabled: currentAppState.zenModeEnabled,
    };

    excalidrawAPI.updateScene({
      appState: {
        viewModeEnabled: true,
        zenModeEnabled: true,
      },
    });
    navigateToSlide(initialIndex);

    const doc = rootRef.current?.ownerDocument;
    if (doc?.documentElement.requestFullscreen && !doc.fullscreenElement) {
      doc.documentElement.requestFullscreen().catch(() => {
        // Fullscreen may be blocked outside user gesture; overlay still works
      });
    }

    return () => {
      excalidrawAPI.setViewport(null);
      if (previousAppStateRef.current) {
        excalidrawAPI.updateScene({
          appState: previousAppStateRef.current,
        });
      }
      if (doc?.fullscreenElement) {
        doc.exitFullscreen().catch(() => {});
      }
    };
  }, [excalidrawAPI, initialIndex, navigateToSlide]);

  useEffect(() => {
    const win = rootRef.current?.ownerDocument.defaultView;
    if (!win) {
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (gridOpen) {
          setGridOpen(false);
        } else {
          onExit();
        }
        return;
      }

      if (e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") {
        e.preventDefault();
        navigateToSlide(currentIndex + 1);
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        navigateToSlide(currentIndex - 1);
      } else if (e.key === "Home") {
        e.preventDefault();
        navigateToSlide(0);
      } else if (e.key === "End") {
        e.preventDefault();
        navigateToSlide(slides.length - 1);
      } else if (e.key.toLowerCase() === "l") {
        setLaserEnabled((prev) => !prev);
      } else if (e.key.toLowerCase() === "g") {
        setGridOpen((prev) => !prev);
      }
    };

    win.addEventListener("keydown", handleKeyDown);
    return () => win.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, gridOpen, navigateToSlide, onExit, slides.length]);

  const currentSlide = slides[currentIndex];

  return (
    <div
      ref={rootRef}
      className={`presentation-player-overlay ${
        laserEnabled ? "is-laser-active" : ""
      }`}
      onMouseMove={(e) => {
        if (laserEnabled) {
          setLaserPoint({ x: e.clientX, y: e.clientY });
        }
      }}
      onMouseLeave={() => setLaserPoint(null)}
    >
      {laserEnabled && laserPoint && (
        <div
          className="presentation-player__laser"
          style={{ left: laserPoint.x, top: laserPoint.y }}
        />
      )}

      {gridOpen && (
        <div className="presentation-player__grid-modal">
          <div className="presentation-player__grid-header">
            <strong>All Slides ({slides.length})</strong>
            <button type="button" onClick={() => setGridOpen(false)}>
              Close
            </button>
          </div>
          <div className="presentation-player__grid">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                className={`presentation-player__grid-item ${
                  idx === currentIndex ? "is-active" : ""
                }`}
                onClick={() => {
                  setGridOpen(false);
                  navigateToSlide(idx);
                }}
              >
                <span>#{idx + 1}</span>
                <strong>{slide.name}</strong>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="presentation-player__bar">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => navigateToSlide(currentIndex - 1)}
          title="Previous (Left Arrow)"
          aria-label="Previous slide"
        >
          {ChevronLeftSingleIcon}
        </button>
        <span className="presentation-player__counter">
          {currentSlide?.name} ({currentIndex + 1} / {slides.length})
        </span>
        <button
          type="button"
          disabled={currentIndex >= slides.length - 1}
          onClick={() => navigateToSlide(currentIndex + 1)}
          title="Next (Right Arrow / Space)"
          aria-label="Next slide"
        >
          {ChevronRightIcon}
        </button>
        <div className="presentation-player__divider" />
        <button
          type="button"
          className={laserEnabled ? "is-active" : ""}
          onClick={() => setLaserEnabled((prev) => !prev)}
          title="Toggle Laser Pointer (L)"
        >
          {LaserIcon}
          <span>Laser</span>
        </button>
        <button
          type="button"
          className={gridOpen ? "is-active" : ""}
          onClick={() => setGridOpen((prev) => !prev)}
          title="Slide Overview (G)"
        >
          {GridIcon}
          <span>Grid</span>
        </button>
        <button
          type="button"
          className="presentation-player__exit"
          onClick={onExit}
          title="Exit Presentation (Esc)"
        >
          {CloseIcon}
          <span>Exit</span>
        </button>
      </div>
    </div>
  );
};
