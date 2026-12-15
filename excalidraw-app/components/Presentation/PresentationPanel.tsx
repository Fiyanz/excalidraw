import React, { useRef, useState } from "react";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { usePresentationDeck } from "../../hooks/usePresentationDeck";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DownloadIcon,
  PlayIcon,
  PlusIcon,
} from "../icons";

import "./PresentationPanel.scss";

import type { PresentationSlide } from "../../hooks/usePresentationDeck";

interface PresentationPanelProps {
  excalidrawAPI: ExcalidrawImperativeAPI | null;
  presentationOrder: string[];
  onOrderChange: (order: string[]) => void;
  onStartPresentation: (
    slides: PresentationSlide[],
    startIndex: number,
  ) => void;
}

export const PresentationPanel: React.FC<PresentationPanelProps> = ({
  excalidrawAPI,
  presentationOrder,
  onOrderChange,
  onStartPresentation,
}) => {
  const {
    slides,
    thumbnails,
    reorderSlide,
    focusSlide,
    addSlideFrame,
    exportSlidesAsPng,
  } = usePresentationDeck({
    excalidrawAPI,
    presentationOrder,
    onOrderChange,
  });

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const handleExport = async () => {
    const doc = rootRef.current?.ownerDocument ?? document;
    setExporting(true);
    try {
      await exportSlidesAsPng(doc);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="presentation-panel" ref={rootRef}>
      <div className="presentation-panel__header">
        <div>
          <h3 className="presentation-panel__title">Presentation</h3>
          <p className="presentation-panel__subtitle">
            Each Excalidraw Frame becomes a slide.
          </p>
        </div>
        <button
          type="button"
          className="presentation-panel__play"
          disabled={slides.length === 0}
          onClick={() => onStartPresentation(slides, 0)}
        >
          {PlayIcon}
          <span>Present</span>
        </button>
      </div>

      <div className="presentation-panel__actions">
        <button
          type="button"
          className="presentation-panel__btn"
          onClick={addSlideFrame}
          disabled={!excalidrawAPI}
        >
          {PlusIcon}
          <span>Add Slide (16:9)</span>
        </button>
        <button
          type="button"
          className="presentation-panel__btn"
          onClick={handleExport}
          disabled={slides.length === 0 || exporting}
        >
          {DownloadIcon}
          <span>{exporting ? "Exporting..." : "Export PNGs"}</span>
        </button>
      </div>

      {slides.length === 0 ? (
        <div className="presentation-panel__empty">
          No frames on canvas yet. Click <strong>+ Add Slide (16:9)</strong> or
          draw a Frame (<code>F</code>) to create your first slide.
        </div>
      ) : (
        <div className="presentation-panel__list">
          {slides.map((slide, idx) => (
            <div
              key={slide.id}
              className={`presentation-slide-card ${
                dragIndex === idx ? "is-dragging" : ""
              }`}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) {
                  reorderSlide(dragIndex, idx);
                  setDragIndex(null);
                }
              }}
              onDragEnd={() => setDragIndex(null)}
              onClick={() => focusSlide(slide.id)}
            >
              <div className="presentation-slide-card__num">{idx + 1}</div>
              <div className="presentation-slide-card__thumb">
                {thumbnails[slide.id] ? (
                  <img src={thumbnails[slide.id]} alt={slide.name} />
                ) : (
                  <span>Slide</span>
                )}
              </div>
              <div className="presentation-slide-card__info">
                <div className="presentation-slide-card__name">
                  {slide.name}
                </div>
                <div
                  className="presentation-slide-card__controls"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    title="Move up"
                    aria-label="Move up"
                    disabled={idx === 0}
                    onClick={() => reorderSlide(idx, idx - 1)}
                  >
                    {ArrowUpIcon}
                  </button>
                  <button
                    type="button"
                    title="Move down"
                    aria-label="Move down"
                    disabled={idx === slides.length - 1}
                    onClick={() => reorderSlide(idx, idx + 1)}
                  >
                    {ArrowDownIcon}
                  </button>
                  <button
                    type="button"
                    title="Present from here"
                    aria-label="Present from here"
                    onClick={() => onStartPresentation(slides, idx)}
                  >
                    {PlayIcon}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
