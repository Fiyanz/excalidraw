import { useCallback, useEffect, useMemo, useState } from "react";
import { exportScene, getNonDeletedElements } from "@excalidraw/excalidraw";
import {
  isFrameLikeElement,
  newFrameElement,
  syncInvalidIndices,
} from "@excalidraw/element";

import type {
  ExcalidrawFrameLikeElement,
  NonDeleted,
  Ordered,
} from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { generateSceneThumbnail } from "../data/sceneThumbnail";

const SLIDE_DEFAULT_WIDTH = 1280;
const SLIDE_DEFAULT_HEIGHT = 720;
const SLIDE_GAP_X = 120;

export interface PresentationSlide {
  id: string;
  name: string;
  frame: NonDeleted<ExcalidrawFrameLikeElement>;
  index: number;
}

export function reconcileSlideOrder(
  frames: readonly NonDeleted<ExcalidrawFrameLikeElement>[],
  savedOrder: readonly string[],
): NonDeleted<ExcalidrawFrameLikeElement>[] {
  const frameById = new Map(frames.map((frame) => [frame.id, frame]));
  const ordered: NonDeleted<ExcalidrawFrameLikeElement>[] = [];
  const seen = new Set<string>();

  for (const id of savedOrder) {
    const frame = frameById.get(id);
    if (frame && !seen.has(id)) {
      ordered.push(frame);
      seen.add(id);
    }
  }

  const remaining = frames
    .filter((frame) => !seen.has(frame.id))
    .sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));

  return [...ordered, ...remaining];
}

export function reorderSlideIds(
  ids: readonly string[],
  fromIndex: number,
  toIndex: number,
): string[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= ids.length ||
    toIndex >= ids.length ||
    fromIndex === toIndex
  ) {
    return [...ids];
  }

  const next = [...ids];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function computeNextSlidePosition(
  existingFrames: readonly NonDeleted<ExcalidrawFrameLikeElement>[],
): { x: number; y: number } {
  if (existingFrames.length === 0) {
    return { x: 0, y: 0 };
  }

  let rightmost = existingFrames[0];
  for (const frame of existingFrames) {
    if (frame.x + frame.width > rightmost.x + rightmost.width) {
      rightmost = frame;
    }
  }

  return {
    x: rightmost.x + rightmost.width + SLIDE_GAP_X,
    y: rightmost.y,
  };
}

function computeFramesSignature(
  elements: readonly {
    id: string;
    type: string;
    isDeleted: boolean;
    x: number;
    y: number;
    width: number;
    height: number;
    version: number;
    name?: string | null;
  }[],
): string {
  return elements
    .filter((el) => !el.isDeleted && isFrameLikeElement(el as any))
    .map(
      (f) =>
        `${f.id}:${f.name ?? ""}:${f.x}:${f.y}:${f.width}:${f.height}:${
          f.version
        }`,
    )
    .join("|");
}

interface UsePresentationDeckOptions {
  excalidrawAPI: ExcalidrawImperativeAPI | null;
  presentationOrder: string[];
  onOrderChange: (order: string[]) => void;
}

export function usePresentationDeck({
  excalidrawAPI,
  presentationOrder,
  onOrderChange,
}: UsePresentationDeckOptions) {
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});
  const [frameSignature, setFrameSignature] = useState(() =>
    excalidrawAPI
      ? computeFramesSignature(excalidrawAPI.getSceneElements())
      : "",
  );

  useEffect(() => {
    if (!excalidrawAPI) {
      return;
    }
    setFrameSignature(computeFramesSignature(excalidrawAPI.getSceneElements()));
    return excalidrawAPI.onChange((elements) => {
      const nextSignature = computeFramesSignature(elements);
      setFrameSignature((prev) =>
        prev === nextSignature ? prev : nextSignature,
      );
    });
  }, [excalidrawAPI]);

  const slides: PresentationSlide[] = useMemo(() => {
    if (!excalidrawAPI || frameSignature === "__never__") {
      return [];
    }
    const nonDeleted = getNonDeletedElements(excalidrawAPI.getSceneElements());
    const frames = nonDeleted.filter(
      (el): el is NonDeleted<Ordered<ExcalidrawFrameLikeElement>> =>
        isFrameLikeElement(el),
    );
    const orderedFrames = reconcileSlideOrder(frames, presentationOrder);
    return orderedFrames.map((frame, index) => ({
      id: frame.id,
      name: frame.name?.trim() || `Slide ${index + 1}`,
      frame,
      index,
    }));
  }, [excalidrawAPI, frameSignature, presentationOrder]);

  useEffect(() => {
    if (!excalidrawAPI || slides.length === 0) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      const nextThumbs: Record<string, string> = {};
      for (const slide of slides) {
        if (cancelled) {
          return;
        }
        const thumb = await generateSceneThumbnail(excalidrawAPI, {
          frame: slide.frame,
          maxWidthOrHeight: 240,
        });
        if (thumb) {
          nextThumbs[slide.id] = thumb;
        }
      }
      if (!cancelled) {
        setThumbnails(nextThumbs);
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [excalidrawAPI, slides]);

  const reorderSlide = useCallback(
    (fromIndex: number, toIndex: number) => {
      const currentIds = slides.map((s) => s.id);
      const nextOrder = reorderSlideIds(currentIds, fromIndex, toIndex);
      onOrderChange(nextOrder);
    },
    [onOrderChange, slides],
  );

  const focusSlide = useCallback(
    (frameId: string) => {
      if (!excalidrawAPI) {
        return;
      }
      const slide = slides.find((s) => s.id === frameId);
      if (!slide) {
        return;
      }
      excalidrawAPI.setViewport({
        target: slide.frame,
        fit: "scale-down",
        animation: { duration: 260 },
      });
    },
    [excalidrawAPI, slides],
  );

  const addSlideFrame = useCallback(() => {
    if (!excalidrawAPI) {
      return;
    }
    const existingElements = excalidrawAPI.getSceneElements();
    const existingFrames = slides.map((s) => s.frame);
    const position = computeNextSlidePosition(existingFrames);
    const nextNumber = existingFrames.length + 1;

    const frame = newFrameElement({
      x: position.x,
      y: position.y,
      width: SLIDE_DEFAULT_WIDTH,
      height: SLIDE_DEFAULT_HEIGHT,
      name: `Slide ${nextNumber}`,
    });

    const updatedElements = syncInvalidIndices([...existingElements, frame]);
    excalidrawAPI.updateScene({ elements: updatedElements });
    onOrderChange([...slides.map((s) => s.id), frame.id]);
    excalidrawAPI.setViewport({
      target: frame,
      fit: "scale-down",
      animation: { duration: 260 },
    });
  }, [excalidrawAPI, onOrderChange, slides]);

  const exportSlidesAsPng = useCallback(
    async (ownerDocument: Document) => {
      if (!excalidrawAPI || slides.length === 0) {
        return;
      }
      const elements = getNonDeletedElements(excalidrawAPI.getSceneElements());
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();

      for (const slide of slides) {
        const blob = await exportScene({
          type: "png",
          data: { elements, appState, files },
          config: { exportingFrame: slide.frame, scale: 2 },
        });
        const url = URL.createObjectURL(blob);
        const link = ownerDocument.createElement("a");
        link.href = url;
        link.download = `${slide.name.replace(/[^a-z0-9-_]+/gi, "_")}.png`;
        link.click();
        URL.revokeObjectURL(url);
      }
    },
    [excalidrawAPI, slides],
  );

  return {
    slides,
    thumbnails,
    reorderSlide,
    focusSlide,
    addSlideFrame,
    exportSlidesAsPng,
  };
}
