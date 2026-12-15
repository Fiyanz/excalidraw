import { describe, expect, it } from "vitest";

import type {
  ExcalidrawFrameLikeElement,
  NonDeleted,
} from "@excalidraw/element/types";

import {
  computeNextSlidePosition,
  reconcileSlideOrder,
  reorderSlideIds,
} from "../usePresentationDeck";

function makeFrame(
  id: string,
  x: number,
  y = 0,
  width = 1280,
): NonDeleted<ExcalidrawFrameLikeElement> {
  return {
    id,
    type: "frame",
    x,
    y,
    width,
    height: 720,
    name: id,
    isDeleted: false,
  } as unknown as NonDeleted<ExcalidrawFrameLikeElement>;
}

describe("usePresentationDeck helpers", () => {
  it("preserves persisted slide order and appends new frames sorted left-to-right", () => {
    const f1 = makeFrame("f1", 0);
    const f2 = makeFrame("f2", 2000);
    const f3 = makeFrame("f3", 1000);

    const ordered = reconcileSlideOrder([f1, f2, f3], ["f2"]);
    expect(ordered.map((f) => f.id)).toEqual(["f2", "f1", "f3"]);
  });

  it("reorders slide IDs cleanly without mutating original array", () => {
    const original = ["a", "b", "c"];
    expect(reorderSlideIds(original, 0, 2)).toEqual(["b", "c", "a"]);
    expect(reorderSlideIds(original, 2, 0)).toEqual(["c", "a", "b"]);
    expect(reorderSlideIds(original, -1, 1)).toEqual(["a", "b", "c"]);
    expect(original).toEqual(["a", "b", "c"]);
  });

  it("computes next slide frame position to the right of rightmost frame", () => {
    expect(computeNextSlidePosition([])).toEqual({ x: 0, y: 0 });
    const f1 = makeFrame("f1", 100, 50, 1280);
    expect(computeNextSlidePosition([f1])).toEqual({ x: 1500, y: 50 });
  });
});
