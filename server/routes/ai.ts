import { Hono } from "hono";
import { stream } from "hono/streaming";
import { z } from "zod";

import { requireAuth } from "../middleware/requireAuth";
import {
  SSE_DONE_FRAME,
  formatSseChunk,
  resolveModelForEndpoint,
  streamDiagramToCode,
  streamTextToDiagram,
} from "../services/aiProvider";
import { consumeAiQuota } from "../services/aiQuotaService";

import type { StreamChunkPayload } from "../services/aiProvider";
import type { QuotaStatus } from "../services/aiQuotaService";
import type { Context } from "hono";
import type { AppEnv } from "../types";

const ttdRequestSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string().min(1).max(20_000),
      }),
    )
    .min(1),
});

const d2cRequestSchema = z.object({
  texts: z.string().max(20_000).optional().default(""),
  image: z.string().min(1),
  theme: z.string().optional().default("light"),
});

function respondWithSseStream(
  c: Context<AppEnv>,
  quota: QuotaStatus,
  generator: AsyncGenerator<StreamChunkPayload>,
) {
  c.header("Content-Type", "text/event-stream; charset=utf-8");
  c.header("Cache-Control", "no-cache, no-transform");
  c.header("Connection", "keep-alive");
  c.header("X-Ratelimit-Limit", String(quota.limit));
  c.header("X-Ratelimit-Remaining", String(quota.remaining));

  return stream(c, async (sseStream) => {
    try {
      for await (const chunk of generator) {
        await sseStream.write(formatSseChunk(chunk));
      }
      await sseStream.write(SSE_DONE_FRAME);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "AI generation failed";
      await sseStream.write(
        formatSseChunk({
          type: "error",
          error: { message, status: 500 },
        }),
      );
      await sseStream.write(SSE_DONE_FRAME);
    }
  });
}

export function createAiRoutes(): Hono<AppEnv> {
  const router = new Hono<AppEnv>();
  router.use("*", requireAuth);

  router.post("/text-to-diagram/chat-streaming", async (c) => {
    const user = c.get("user");
    const body = ttdRequestSchema.parse(await c.req.json());
    const model = resolveModelForEndpoint("ttd");
    const quota = await consumeAiQuota(user.id, "ttd", model);

    return respondWithSseStream(
      c,
      quota,
      streamTextToDiagram(body.messages, c.req.raw.signal),
    );
  });

  router.post("/diagram-to-code/generate-streaming", async (c) => {
    const user = c.get("user");
    const body = d2cRequestSchema.parse(await c.req.json());
    const model = resolveModelForEndpoint("d2c");
    const quota = await consumeAiQuota(user.id, "d2c", model);

    return respondWithSseStream(
      c,
      quota,
      streamDiagramToCode(
        { texts: body.texts, image: body.image, theme: body.theme },
        c.req.raw.signal,
      ),
    );
  });

  return router;
}
