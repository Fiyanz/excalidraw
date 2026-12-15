import { Hono } from "hono";
import { cors } from "hono/cors";
import { ZodError } from "zod";

import { getAuth } from "./auth";
import { AppError, RateLimitError } from "./errors/AppError";
import { createAiRoutes } from "./routes/ai";
import { createCommentRoutes } from "./routes/comments";
import { createFolderRoutes } from "./routes/folders";
import { createShareRoutes } from "./routes/share";
import { createVersionRoutes } from "./routes/versions";
import { createWorkspaceRoutes } from "./routes/workspaces";

import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { AppEnv } from "./types";

export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>().basePath("/api");

  app.use(
    "*",
    cors({
      origin: (origin) => origin || "*",
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      exposeHeaders: ["X-Ratelimit-Limit", "X-Ratelimit-Remaining"],
    }),
  );

  app.onError((err, c) => {
    if (err instanceof RateLimitError) {
      c.header("X-Ratelimit-Limit", String(err.limit));
      c.header("X-Ratelimit-Remaining", String(err.remaining));
      return c.json(
        { error: err.message, code: err.code, statusCode: 429 },
        429,
      );
    }

    if (err instanceof AppError) {
      return c.json(
        {
          error: err.message,
          code: err.code,
          statusCode: err.statusCode,
        },
        err.statusCode as ContentfulStatusCode,
      );
    }

    if (err instanceof ZodError) {
      return c.json(
        {
          error: "Invalid request payload",
          code: "VALIDATION_ERROR",
          details: err.issues,
        },
        400,
      );
    }

    console.error("[api] Unhandled error:", err);
    return c.json(
      {
        error: "Internal server error",
        message:
          process.env.NODE_ENV !== "production" && err instanceof Error
            ? err.message
            : undefined,
      },
      500,
    );
  });

  app.get("/health", (c) => {
    return c.json({ status: "ok", runtime: "hono" });
  });

  app.all("/auth/*", (c) => {
    return getAuth().handler(c.req.raw);
  });

  app.route("/folders", createFolderRoutes());
  app.route("/workspaces", createWorkspaceRoutes());
  app.route("/workspaces", createCommentRoutes());
  app.route("/workspaces", createVersionRoutes());
  app.route("/share", createShareRoutes());
  app.route("/v1/ai", createAiRoutes());

  return app;
}
