import { describe, expect, it } from "vitest";

import { createApp } from "../../app";
import {
  SSE_DONE_FRAME,
  buildDiagramToCodePrompt,
  formatSseChunk,
} from "../../services/aiProvider";

describe("AI SSE & Hono App", () => {
  it("formats StreamChunk frames matching Excalidraw TTDStreamFetch protocol", () => {
    const chunk = formatSseChunk({ type: "content", delta: "graph TD;" });
    expect(chunk).toBe('data: {"type":"content","delta":"graph TD;"}\n\n');
    expect(SSE_DONE_FRAME).toBe("data: [DONE]\n\n");
  });

  it("builds Diagram-to-Code prompt including theme and detected texts", () => {
    const prompt = buildDiagramToCodePrompt("Login Form\nSubmit", "dark");
    expect(prompt).toContain("dark");
    expect(prompt).toContain("Login Form");
    expect(prompt).toContain("Tailwind");
  });

  it("serves /api/health with status ok", async () => {
    const app = createApp();
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", runtime: "hono" });
  });
});
