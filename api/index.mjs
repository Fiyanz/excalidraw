var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// server/app.ts
import { Hono as Hono7 } from "hono";
import { cors } from "hono/cors";
import { ZodError } from "zod";

// server/auth.ts
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

// server/db/index.ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

// server/db/schema.ts
var schema_exports = {};
__export(schema_exports, {
  account: () => account,
  aiUsageLogs: () => aiUsageLogs,
  commentRelations: () => commentRelations,
  comments: () => comments,
  folderRelations: () => folderRelations,
  folders: () => folders,
  session: () => session,
  user: () => user,
  userRelations: () => userRelations,
  verification: () => verification,
  workspaceFileRelations: () => workspaceFileRelations,
  workspaceFiles: () => workspaceFiles,
  workspaceRelations: () => workspaceRelations,
  workspaceVersionRelations: () => workspaceVersionRelations,
  workspaceVersions: () => workspaceVersions,
  workspaces: () => workspaces
});
import { relations } from "drizzle-orm";
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";
var user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});
var session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" })
  },
  (table) => [index("idx_session_user_id").on(table.userId)]
);
var account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [index("idx_account_user_id").on(table.userId)]
);
var verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow()
  },
  (table) => [index("idx_verification_identifier").on(table.identifier)]
);
var folders = pgTable(
  "folders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references(() => folders.id, {
      onDelete: "cascade"
    }),
    name: text("name").notNull(),
    color: text("color"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("idx_folders_user_parent").on(table.userId, table.parentId)
  ]
);
var workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => folders.id, {
      onDelete: "set null"
    }),
    name: text("name").notNull(),
    sceneData: jsonb("scene_data").$type().notNull().default({ elements: [], appState: {} }),
    presentationOrder: jsonb("presentation_order").$type().notNull().default([]),
    thumbnail: text("thumbnail"),
    elementCount: integer("element_count").notNull().default(0),
    shareToken: text("share_token").unique(),
    isPublic: boolean("is_public").notNull().default(false),
    lastSavedAt: timestamp("last_saved_at", { withTimezone: true }).notNull().defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("idx_workspaces_user_list").on(
      table.userId,
      table.deletedAt,
      table.folderId,
      table.updatedAt
    )
  ]
);
var workspaceFiles = pgTable(
  "workspace_files",
  {
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    mimeType: text("mime_type").notNull(),
    dataUrl: text("data_url"),
    blobUrl: text("blob_url"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    primaryKey({ columns: [table.workspaceId, table.id] }),
    index("idx_workspace_files_ws").on(table.workspaceId)
  ]
);
var workspaceVersions = pgTable(
  "workspace_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null"
    }),
    versionNumber: integer("version_number").notNull(),
    label: text("label"),
    isAuto: boolean("is_auto").notNull().default(true),
    sceneData: jsonb("scene_data").$type().notNull(),
    thumbnail: text("thumbnail"),
    elementCount: integer("element_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("idx_versions_ws_created").on(table.workspaceId, table.createdAt),
    uniqueIndex("uq_versions_ws_num").on(
      table.workspaceId,
      table.versionNumber
    )
  ]
);
var comments = pgTable(
  "comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id").notNull().references(() => workspaces.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, {
      onDelete: "set null"
    }),
    authorName: text("author_name").notNull(),
    parentId: uuid("parent_id").references(() => comments.id, {
      onDelete: "cascade"
    }),
    sceneX: doublePrecision("scene_x"),
    sceneY: doublePrecision("scene_y"),
    elementId: text("element_id"),
    body: text("body").notNull(),
    resolved: boolean("resolved").notNull().default(false),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: text("resolved_by").references(() => user.id, {
      onDelete: "set null"
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("idx_comments_ws_resolved").on(
      table.workspaceId,
      table.resolved,
      table.createdAt
    ),
    index("idx_comments_parent").on(table.parentId)
  ]
);
var aiUsageLogs = pgTable(
  "ai_usage_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    index("idx_ai_usage_user_created").on(table.userId, table.createdAt)
  ]
);
var userRelations = relations(user, ({ many }) => ({
  folders: many(folders),
  workspaces: many(workspaces)
}));
var folderRelations = relations(folders, ({ one, many }) => ({
  owner: one(user, { fields: [folders.userId], references: [user.id] }),
  parent: one(folders, {
    fields: [folders.parentId],
    references: [folders.id],
    relationName: "folderHierarchy"
  }),
  children: many(folders, { relationName: "folderHierarchy" }),
  workspaces: many(workspaces)
}));
var workspaceRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(user, { fields: [workspaces.userId], references: [user.id] }),
  folder: one(folders, {
    fields: [workspaces.folderId],
    references: [folders.id]
  }),
  files: many(workspaceFiles),
  versions: many(workspaceVersions),
  comments: many(comments)
}));
var workspaceFileRelations = relations(workspaceFiles, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceFiles.workspaceId],
    references: [workspaces.id]
  })
}));
var workspaceVersionRelations = relations(
  workspaceVersions,
  ({ one }) => ({
    workspace: one(workspaces, {
      fields: [workspaceVersions.workspaceId],
      references: [workspaces.id]
    })
  })
);
var commentRelations = relations(comments, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [comments.workspaceId],
    references: [workspaces.id]
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: "commentThread"
  }),
  replies: many(comments, { relationName: "commentThread" })
}));

// server/db/index.ts
var cachedPool = null;
var cachedDb = null;
function isLocalConnection(connectionString) {
  return connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
}
function buildSslConfig(connectionString) {
  if (isLocalConnection(connectionString)) {
    return false;
  }
  const ca = process.env.DATABASE_SSL_CA?.trim();
  return {
    rejectUnauthorized: true,
    ...ca ? { ca } : {}
  };
}
function getPool() {
  if (cachedPool) {
    return cachedPool;
  }
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is required");
  }
  const pool = new Pool({
    connectionString,
    max: 5,
    // Keep below TiDB Cloud Starter idle connection reset thresholds
    idleTimeoutMillis: 2e4,
    connectionTimeoutMillis: 1e4,
    keepAlive: true,
    ssl: buildSslConfig(connectionString)
  });
  pool.on("error", (err) => {
    console.error("[db] Unexpected idle client error:", err);
  });
  cachedPool = pool;
  return pool;
}
function getDb() {
  if (cachedDb) {
    return cachedDb;
  }
  cachedDb = drizzle(getPool(), { schema: schema_exports });
  return cachedDb;
}

// server/auth.ts
var cachedAuth = null;
function resolveTrustedOrigins() {
  const origins = /* @__PURE__ */ new Set([
    "http://localhost:3000",
    "http://localhost:3001"
  ]);
  const envCandidates = [
    process.env.BETTER_AUTH_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : void 0,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : void 0,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : void 0
  ];
  for (const candidate of envCandidates) {
    if (candidate) {
      origins.add(candidate.replace(/\/+$/, ""));
    }
  }
  return [...origins];
}
function buildSocialProviders() {
  const providers = {};
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    providers.github = {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET
    };
  }
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    providers.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET
    };
  }
  return providers;
}
function resolveAuthSecret() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (secret) {
    return secret;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "BETTER_AUTH_SECRET environment variable is required in production"
    );
  }
  return "excalidraw-local-dev-secret-change-in-prod";
}
function createAuth() {
  return betterAuth({
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: schema_exports
    }),
    secret: resolveAuthSecret(),
    baseURL: process.env.BETTER_AUTH_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3001"),
    trustedOrigins: resolveTrustedOrigins(),
    emailAndPassword: {
      enabled: true
    },
    socialProviders: buildSocialProviders()
  });
}
function getAuth() {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}

// server/errors/AppError.ts
var AppError = class extends Error {
  statusCode;
  code;
  constructor(message, statusCode, code) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
  }
};
var UnauthorizedError = class extends AppError {
  constructor(message = "Authentication required") {
    super(message, 401, "UNAUTHORIZED");
  }
};
var ForbiddenError = class extends AppError {
  constructor(message = "You do not have access to this resource") {
    super(message, 403, "FORBIDDEN");
  }
};
var NotFoundError = class extends AppError {
  constructor(resource = "Resource") {
    super(`${resource} not found`, 404, "NOT_FOUND");
  }
};
var ValidationError = class extends AppError {
  constructor(message) {
    super(message, 400, "VALIDATION_ERROR");
  }
};
var RateLimitError = class extends AppError {
  limit;
  remaining;
  constructor(limit, remaining = 0) {
    super("Daily AI request limit exceeded", 429, "RATE_LIMIT_EXCEEDED");
    this.limit = limit;
    this.remaining = remaining;
  }
};

// server/routes/ai.ts
import { Hono } from "hono";
import { stream } from "hono/streaming";
import { z } from "zod";

// server/middleware/requireAuth.ts
var requireAuth = async (c, next) => {
  const session2 = await getAuth().api.getSession({
    headers: c.req.raw.headers
  });
  if (!session2?.user) {
    throw new UnauthorizedError();
  }
  c.set("user", {
    id: session2.user.id,
    name: session2.user.name,
    email: session2.user.email,
    image: session2.user.image
  });
  await next();
};

// server/services/aiProvider.ts
import OpenAI from "openai";
var TTD_SYSTEM_PROMPT = `You are a diagram assistant inside Excalidraw.
Convert the user's request into valid Mermaid syntax.
Output ONLY the raw Mermaid code block or Mermaid diagram definition without unnecessary prose.
Supported reliable diagrams: flowchart (TD/LR), sequenceDiagram, classDiagram.`;
function buildDiagramToCodePrompt(texts, theme) {
  return [
    "You are an expert frontend engineer converting a hand-drawn wireframe sketch into a single-file interactive HTML document.",
    'Include Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>).',
    `Match the requested color theme: ${theme === "dark" ? "dark" : "light"}.`,
    texts.trim() ? `Detected labels inside the sketch:
${texts.trim()}` : "",
    "Output ONLY valid HTML starting with <!DOCTYPE html>. Do not wrap in markdown fences."
  ].filter(Boolean).join("\n\n");
}
function formatSseChunk(chunk) {
  return `data: ${JSON.stringify(chunk)}

`;
}
var SSE_DONE_FRAME = "data: [DONE]\n\n";
function getProviderConfig() {
  const apiKey = process.env.AI_API_KEY?.trim();
  if (!apiKey) {
    throw new ValidationError(
      "AI_API_KEY is not configured on the server environment"
    );
  }
  const provider = (process.env.AI_PROVIDER || "openai").toLowerCase();
  const baseURL = process.env.AI_BASE_URL?.trim() || void 0;
  const ttdModel = process.env.AI_MODEL_TTD?.trim() || "gpt-4o-mini";
  const d2cModel = process.env.AI_MODEL_D2C?.trim() || "gpt-4o";
  return { provider, apiKey, baseURL, ttdModel, d2cModel };
}
function resolveModelForEndpoint(kind) {
  const { ttdModel, d2cModel } = getProviderConfig();
  return kind === "ttd" ? ttdModel : d2cModel;
}
async function* streamWithOpenAI(model, messages, signal) {
  const { apiKey, baseURL } = getProviderConfig();
  const client = new OpenAI({ apiKey, ...baseURL ? { baseURL } : {} });
  const stream2 = await client.chat.completions.create(
    {
      model,
      messages,
      stream: true
    },
    { signal }
  );
  for await (const part of stream2) {
    const delta = part.choices[0]?.delta?.content;
    if (delta) {
      yield { type: "content", delta };
    }
    const finishReason = part.choices[0]?.finish_reason;
    if (finishReason) {
      yield {
        type: "done",
        finishReason
      };
    }
  }
}
async function* streamWithAnthropic(model, system, messages, signal) {
  const { apiKey, baseURL } = getProviderConfig();
  const endpoint = `${(baseURL || "https://api.anthropic.com").replace(
    /\/+$/,
    ""
  )}/v1/messages`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system,
      messages,
      stream: true
    }),
    signal
  });
  if (!response.ok || !response.body) {
    const errText = await response.text();
    throw new Error(errText || `Anthropic API error (${response.status})`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data: ")) {
          continue;
        }
        const rawJson = line.slice(6);
        try {
          const event = JSON.parse(rawJson);
          if (event.type === "content_block_delta" && event.delta?.type === "text_delta" && event.delta.text) {
            yield { type: "content", delta: event.delta.text };
          } else if (event.type === "message_stop") {
            yield { type: "done", finishReason: "stop" };
          }
        } catch {
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
function streamTextToDiagram(messages, signal) {
  const { provider, ttdModel } = getProviderConfig();
  if (provider === "anthropic") {
    const userAssistantMessages = messages.filter((m) => m.role !== "system").map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content
    }));
    return streamWithAnthropic(
      ttdModel,
      TTD_SYSTEM_PROMPT,
      userAssistantMessages,
      signal
    );
  }
  return streamWithOpenAI(
    ttdModel,
    [
      { role: "system", content: TTD_SYSTEM_PROMPT },
      ...messages.map((m) => ({ role: m.role, content: m.content }))
    ],
    signal
  );
}
function streamDiagramToCode(input, signal) {
  const { provider, d2cModel } = getProviderConfig();
  const prompt = buildDiagramToCodePrompt(input.texts, input.theme);
  if (provider === "anthropic") {
    const match = input.image.match(/^data:([^;]+);base64,(.+)$/);
    const mediaType = match?.[1] || "image/jpeg";
    const data = match?.[2] || input.image;
    return streamWithAnthropic(
      d2cModel,
      prompt,
      [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: mediaType, data }
            },
            {
              type: "text",
              text: "Generate the interactive HTML implementation for this wireframe."
            }
          ]
        }
      ],
      signal
    );
  }
  return streamWithOpenAI(
    d2cModel,
    [
      { role: "system", content: prompt },
      {
        role: "user",
        content: [
          {
            type: "text",
            text: "Generate the interactive HTML implementation for this wireframe."
          },
          {
            type: "image_url",
            image_url: { url: input.image }
          }
        ]
      }
    ],
    signal
  );
}

// server/services/aiQuotaService.ts
import { and, count, eq, gte } from "drizzle-orm";
var DEFAULT_DAILY_LIMIT = 50;
function getDailyAiLimit() {
  const parsed = parseInt(process.env.AI_DAILY_LIMIT_PER_USER || "", 10);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_DAILY_LIMIT;
}
function startOfUtcDay(date = /* @__PURE__ */ new Date()) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}
async function consumeAiQuota(userId, endpoint, model, db = getDb()) {
  const limit = getDailyAiLimit();
  const since = startOfUtcDay();
  const [row] = await db.select({ total: count() }).from(aiUsageLogs).where(
    and(eq(aiUsageLogs.userId, userId), gte(aiUsageLogs.createdAt, since))
  );
  const used = Number(row?.total ?? 0);
  if (used >= limit) {
    throw new RateLimitError(limit, 0);
  }
  await db.insert(aiUsageLogs).values({
    userId,
    endpoint,
    model
  });
  return {
    limit,
    remaining: Math.max(0, limit - used - 1)
  };
}

// server/routes/ai.ts
var ttdRequestSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant", "system"]),
      content: z.string().min(1).max(2e4)
    })
  ).min(1)
});
var d2cRequestSchema = z.object({
  texts: z.string().max(2e4).optional().default(""),
  image: z.string().min(1),
  theme: z.string().optional().default("light")
});
function respondWithSseStream(c, quota, generator) {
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
      const message = error instanceof Error ? error.message : "AI generation failed";
      await sseStream.write(
        formatSseChunk({
          type: "error",
          error: { message, status: 500 }
        })
      );
      await sseStream.write(SSE_DONE_FRAME);
    }
  });
}
function createAiRoutes() {
  const router = new Hono();
  router.use("*", requireAuth);
  router.post("/text-to-diagram/chat-streaming", async (c) => {
    const user2 = c.get("user");
    const body = ttdRequestSchema.parse(await c.req.json());
    const model = resolveModelForEndpoint("ttd");
    const quota = await consumeAiQuota(user2.id, "ttd", model);
    return respondWithSseStream(
      c,
      quota,
      streamTextToDiagram(body.messages, c.req.raw.signal)
    );
  });
  router.post("/diagram-to-code/generate-streaming", async (c) => {
    const user2 = c.get("user");
    const body = d2cRequestSchema.parse(await c.req.json());
    const model = resolveModelForEndpoint("d2c");
    const quota = await consumeAiQuota(user2.id, "d2c", model);
    return respondWithSseStream(
      c,
      quota,
      streamDiagramToCode(
        { texts: body.texts, image: body.image, theme: body.theme },
        c.req.raw.signal
      )
    );
  });
  return router;
}

// server/routes/comments.ts
import { Hono as Hono2 } from "hono";
import { z as z2 } from "zod";

// server/services/commentService.ts
import { and as and2, asc, eq as eq2 } from "drizzle-orm";
async function assertWorkspaceOwned(db, userId, workspaceId) {
  const [workspace] = await db.select({ id: workspaces.id, userId: workspaces.userId }).from(workspaces).where(and2(eq2(workspaces.id, workspaceId), eq2(workspaces.userId, userId))).limit(1);
  if (!workspace) {
    throw new NotFoundError("Workspace");
  }
  return workspace;
}
function buildCommentThreads(rows, status) {
  const repliesByParent = /* @__PURE__ */ new Map();
  const roots = [];
  for (const row of rows) {
    if (row.parentId) {
      const list = repliesByParent.get(row.parentId) ?? [];
      list.push({
        id: row.id,
        workspaceId: row.workspaceId,
        authorId: row.authorId,
        authorName: row.authorName,
        parentId: row.parentId,
        body: row.body,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt
      });
      repliesByParent.set(row.parentId, list);
    } else {
      roots.push(row);
    }
  }
  return roots.filter((root) => {
    if (status === "open") {
      return !root.resolved;
    }
    if (status === "resolved") {
      return root.resolved;
    }
    return true;
  }).map((root) => ({
    id: root.id,
    workspaceId: root.workspaceId,
    authorId: root.authorId,
    authorName: root.authorName,
    sceneX: root.sceneX ?? 0,
    sceneY: root.sceneY ?? 0,
    elementId: root.elementId,
    body: root.body,
    resolved: root.resolved,
    resolvedAt: root.resolvedAt,
    resolvedBy: root.resolvedBy,
    createdAt: root.createdAt,
    updatedAt: root.updatedAt,
    replies: repliesByParent.get(root.id) ?? []
  }));
}
async function listComments(userId, workspaceId, status = "all", db = getDb()) {
  await assertWorkspaceOwned(db, userId, workspaceId);
  const rows = await db.select().from(comments).where(eq2(comments.workspaceId, workspaceId)).orderBy(asc(comments.createdAt));
  return buildCommentThreads(rows, status);
}
async function createComment(userId, workspaceId, input, db = getDb()) {
  await assertWorkspaceOwned(db, userId, workspaceId);
  const trimmedBody = input.body.trim();
  if (!trimmedBody) {
    throw new ValidationError("Comment body cannot be empty");
  }
  if (input.parentId) {
    const [parent] = await db.select({ id: comments.id, parentId: comments.parentId }).from(comments).where(
      and2(
        eq2(comments.id, input.parentId),
        eq2(comments.workspaceId, workspaceId)
      )
    ).limit(1);
    if (!parent) {
      throw new NotFoundError("Parent comment");
    }
    if (parent.parentId) {
      throw new ValidationError(
        "Nested replies beyond one level are not allowed"
      );
    }
  } else if (typeof input.sceneX !== "number" || typeof input.sceneY !== "number") {
    throw new ValidationError("Root comments require sceneX and sceneY");
  }
  const [created] = await db.insert(comments).values({
    workspaceId,
    authorId: input.authorId,
    authorName: input.authorName,
    parentId: input.parentId ?? null,
    sceneX: input.parentId ? null : input.sceneX,
    sceneY: input.parentId ? null : input.sceneY,
    elementId: input.parentId ? null : input.elementId ?? null,
    body: trimmedBody
  }).returning();
  return created;
}
async function updateComment(userId, workspaceId, commentId, patch, db = getDb()) {
  const workspace = await assertWorkspaceOwned(db, userId, workspaceId);
  const [existing] = await db.select().from(comments).where(
    and2(eq2(comments.id, commentId), eq2(comments.workspaceId, workspaceId))
  ).limit(1);
  if (!existing) {
    throw new NotFoundError("Comment");
  }
  const updateSet = {
    updatedAt: /* @__PURE__ */ new Date()
  };
  if (patch.body !== void 0) {
    if (existing.authorId && existing.authorId !== userId) {
      throw new ForbiddenError("Only the author can edit this comment");
    }
    const trimmed = patch.body.trim();
    if (!trimmed) {
      throw new ValidationError("Comment body cannot be empty");
    }
    updateSet.body = trimmed;
  }
  if (patch.resolved !== void 0) {
    const canResolve = workspace.userId === userId || existing.authorId === userId;
    if (!canResolve) {
      throw new ForbiddenError("Not allowed to resolve this thread");
    }
    updateSet.resolved = patch.resolved;
    updateSet.resolvedAt = patch.resolved ? /* @__PURE__ */ new Date() : null;
    updateSet.resolvedBy = patch.resolved ? userId : null;
  }
  const [updated] = await db.update(comments).set(updateSet).where(
    and2(eq2(comments.id, commentId), eq2(comments.workspaceId, workspaceId))
  ).returning();
  return updated;
}
async function deleteComment(userId, workspaceId, commentId, db = getDb()) {
  const workspace = await assertWorkspaceOwned(db, userId, workspaceId);
  const [existing] = await db.select().from(comments).where(
    and2(eq2(comments.id, commentId), eq2(comments.workspaceId, workspaceId))
  ).limit(1);
  if (!existing) {
    throw new NotFoundError("Comment");
  }
  if (workspace.userId !== userId && existing.authorId !== userId) {
    throw new ForbiddenError("Not allowed to delete this comment");
  }
  await db.delete(comments).where(
    and2(eq2(comments.id, commentId), eq2(comments.workspaceId, workspaceId))
  );
}

// server/routes/comments.ts
var createCommentSchema = z2.object({
  body: z2.string().trim().min(1).max(4e3),
  parentId: z2.string().uuid().optional(),
  sceneX: z2.number().finite().optional(),
  sceneY: z2.number().finite().optional(),
  elementId: z2.string().max(120).nullable().optional()
});
var updateCommentSchema = z2.object({
  body: z2.string().trim().min(1).max(4e3).optional(),
  resolved: z2.boolean().optional()
});
function createCommentRoutes() {
  const router = new Hono2();
  router.use("*", requireAuth);
  router.get("/:id/comments", async (c) => {
    const user2 = c.get("user");
    const rawStatus = c.req.query("status");
    const status = rawStatus === "open" || rawStatus === "resolved" ? rawStatus : "all";
    const threads = await listComments(user2.id, c.req.param("id"), status);
    return c.json(threads);
  });
  router.post("/:id/comments", async (c) => {
    const user2 = c.get("user");
    const body = createCommentSchema.parse(await c.req.json());
    const created = await createComment(user2.id, c.req.param("id"), {
      authorId: user2.id,
      authorName: user2.name || user2.email,
      body: body.body,
      parentId: body.parentId,
      sceneX: body.sceneX,
      sceneY: body.sceneY,
      elementId: body.elementId
    });
    return c.json(created, 201);
  });
  router.patch("/:id/comments/:commentId", async (c) => {
    const user2 = c.get("user");
    const body = updateCommentSchema.parse(await c.req.json());
    const updated = await updateComment(
      user2.id,
      c.req.param("id"),
      c.req.param("commentId"),
      body
    );
    return c.json(updated);
  });
  router.delete("/:id/comments/:commentId", async (c) => {
    const user2 = c.get("user");
    await deleteComment(user2.id, c.req.param("id"), c.req.param("commentId"));
    return c.json({ success: true });
  });
  return router;
}

// server/routes/folders.ts
import { Hono as Hono3 } from "hono";
import { z as z3 } from "zod";

// server/services/folderService.ts
import { and as and3, asc as asc2, eq as eq3 } from "drizzle-orm";
async function assertFolderOwnedByUser(db, userId, folderId) {
  const [folder] = await db.select().from(folders).where(and3(eq3(folders.id, folderId), eq3(folders.userId, userId))).limit(1);
  if (!folder) {
    throw new NotFoundError("Folder");
  }
  return folder;
}
async function assertNoParentCycle(db, userId, folderId, candidateParentId) {
  if (candidateParentId === folderId) {
    throw new ValidationError("A folder cannot be its own parent");
  }
  const userFolders = await db.select({ id: folders.id, parentId: folders.parentId }).from(folders).where(eq3(folders.userId, userId));
  const parentMap = new Map(userFolders.map((f) => [f.id, f.parentId]));
  if (!parentMap.has(candidateParentId)) {
    throw new NotFoundError("Parent folder");
  }
  let cursor = candidateParentId;
  const visited = /* @__PURE__ */ new Set();
  while (cursor) {
    if (cursor === folderId) {
      throw new ValidationError("Moving folder here would create a cycle");
    }
    if (visited.has(cursor)) {
      break;
    }
    visited.add(cursor);
    cursor = parentMap.get(cursor);
  }
}
async function listFolders(userId, db = getDb()) {
  return db.select().from(folders).where(eq3(folders.userId, userId)).orderBy(asc2(folders.sortOrder), asc2(folders.name));
}
async function createFolder(userId, input, db = getDb()) {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new ValidationError("Folder name is required");
  }
  if (input.parentId) {
    await assertFolderOwnedByUser(db, userId, input.parentId);
  }
  const [created] = await db.insert(folders).values({
    userId,
    name: trimmedName,
    parentId: input.parentId ?? null,
    color: input.color ?? null
  }).returning();
  return created;
}
async function updateFolder(userId, folderId, input, db = getDb()) {
  await assertFolderOwnedByUser(db, userId, folderId);
  const patch = {
    updatedAt: /* @__PURE__ */ new Date()
  };
  if (input.name !== void 0) {
    const trimmed = input.name.trim();
    if (!trimmed) {
      throw new ValidationError("Folder name cannot be empty");
    }
    patch.name = trimmed;
  }
  if (input.parentId !== void 0) {
    if (input.parentId !== null) {
      await assertNoParentCycle(db, userId, folderId, input.parentId);
    }
    patch.parentId = input.parentId;
  }
  if (input.color !== void 0) {
    patch.color = input.color;
  }
  if (input.sortOrder !== void 0) {
    patch.sortOrder = input.sortOrder;
  }
  const [updated] = await db.update(folders).set(patch).where(and3(eq3(folders.id, folderId), eq3(folders.userId, userId))).returning();
  if (!updated) {
    throw new NotFoundError("Folder");
  }
  return updated;
}
async function deleteFolder(userId, folderId, db = getDb()) {
  const deleted = await db.delete(folders).where(and3(eq3(folders.id, folderId), eq3(folders.userId, userId))).returning({ id: folders.id });
  if (deleted.length === 0) {
    throw new NotFoundError("Folder");
  }
}

// server/routes/folders.ts
var createFolderSchema = z3.object({
  name: z3.string().trim().min(1).max(120),
  parentId: z3.string().uuid().nullable().optional(),
  color: z3.string().max(32).nullable().optional()
});
var updateFolderSchema = z3.object({
  name: z3.string().trim().min(1).max(120).optional(),
  parentId: z3.string().uuid().nullable().optional(),
  color: z3.string().max(32).nullable().optional(),
  sortOrder: z3.number().int().optional()
});
function createFolderRoutes() {
  const router = new Hono3();
  router.use("*", requireAuth);
  router.get("/", async (c) => {
    const user2 = c.get("user");
    const items = await listFolders(user2.id);
    return c.json(items);
  });
  router.post("/", async (c) => {
    const user2 = c.get("user");
    const body = createFolderSchema.parse(await c.req.json());
    const created = await createFolder(user2.id, body);
    return c.json(created, 201);
  });
  router.patch("/:id", async (c) => {
    const user2 = c.get("user");
    const body = updateFolderSchema.parse(await c.req.json());
    const updated = await updateFolder(user2.id, c.req.param("id"), body);
    return c.json(updated);
  });
  router.delete("/:id", async (c) => {
    const user2 = c.get("user");
    await deleteFolder(user2.id, c.req.param("id"));
    return c.json({ success: true });
  });
  return router;
}

// server/routes/share.ts
import { Hono as Hono4 } from "hono";

// server/services/workspaceService.ts
import crypto from "node:crypto";
import { and as and6, asc as asc3, desc as desc2, eq as eq6, ilike, isNotNull, isNull } from "drizzle-orm";

// server/services/fileStorageService.ts
import { put } from "@vercel/blob";
import { and as and4, eq as eq4 } from "drizzle-orm";
var MAX_FILE_UPLOAD_BYTES = 4 * 1024 * 1024;
function estimateDataUrlBytes(dataUrl) {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx === -1) {
    return Buffer.byteLength(dataUrl, "utf8");
  }
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor(base64.length * 3 / 4);
}
function decodeDataUrlBuffer(dataUrl) {
  const commaIdx = dataUrl.indexOf(",");
  const payload = commaIdx === -1 ? dataUrl : dataUrl.slice(commaIdx + 1);
  return Buffer.from(payload, "base64");
}
async function uploadToVercelBlobIfConfigured(input) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return null;
  }
  const buffer = decodeDataUrlBuffer(input.dataUrl);
  const key = `workspaces/${input.workspaceId}/${input.fileId}`;
  const blob = await put(key, buffer, {
    access: "public",
    contentType: input.mimeType,
    allowOverwrite: true
  });
  return blob.url;
}
async function saveWorkspaceFile(input, db = getDb()) {
  const sizeBytes = estimateDataUrlBytes(input.dataUrl);
  if (sizeBytes > MAX_FILE_UPLOAD_BYTES) {
    throw new ValidationError("File size exceeds 4 MiB limit");
  }
  const blobUrl = await uploadToVercelBlobIfConfigured(input);
  const storedDataUrl = blobUrl ? null : input.dataUrl;
  const [saved] = await db.insert(workspaceFiles).values({
    workspaceId: input.workspaceId,
    id: input.fileId,
    mimeType: input.mimeType,
    dataUrl: storedDataUrl,
    blobUrl,
    sizeBytes
  }).onConflictDoUpdate({
    target: [workspaceFiles.workspaceId, workspaceFiles.id],
    set: {
      mimeType: input.mimeType,
      dataUrl: storedDataUrl,
      blobUrl,
      sizeBytes
    }
  }).returning();
  return saved;
}
async function listWorkspaceFiles(workspaceId, db = getDb()) {
  return db.select().from(workspaceFiles).where(eq4(workspaceFiles.workspaceId, workspaceId));
}
async function getWorkspaceFile(workspaceId, fileId, db = getDb()) {
  const [file] = await db.select().from(workspaceFiles).where(
    and4(
      eq4(workspaceFiles.workspaceId, workspaceId),
      eq4(workspaceFiles.id, fileId)
    )
  ).limit(1);
  if (!file) {
    throw new NotFoundError("File");
  }
  return file;
}

// server/services/versionService.ts
import { and as and5, desc, eq as eq5, inArray, sql } from "drizzle-orm";
var AUTO_SNAPSHOT_INTERVAL_MS = 10 * 60 * 1e3;
var MAX_AUTO_SNAPSHOTS_PER_WORKSPACE = 30;
async function assertWorkspaceOwned2(db, userId, workspaceId) {
  const [workspace] = await db.select().from(workspaces).where(and5(eq5(workspaces.id, workspaceId), eq5(workspaces.userId, userId))).limit(1);
  if (!workspace) {
    throw new NotFoundError("Workspace");
  }
  return workspace;
}
async function getNextVersionNumber(db, workspaceId) {
  const [row] = await db.select({
    maxVersion: sql`COALESCE(MAX(${workspaceVersions.versionNumber}), 0)`
  }).from(workspaceVersions).where(eq5(workspaceVersions.workspaceId, workspaceId));
  return Number(row?.maxVersion ?? 0) + 1;
}
async function pruneOldAutoSnapshots(db, workspaceId) {
  const autoSnapshots = await db.select({ id: workspaceVersions.id }).from(workspaceVersions).where(
    and5(
      eq5(workspaceVersions.workspaceId, workspaceId),
      eq5(workspaceVersions.isAuto, true)
    )
  ).orderBy(desc(workspaceVersions.createdAt));
  if (autoSnapshots.length <= MAX_AUTO_SNAPSHOTS_PER_WORKSPACE) {
    return;
  }
  const idsToDelete = autoSnapshots.slice(MAX_AUTO_SNAPSHOTS_PER_WORKSPACE).map((row) => row.id);
  await db.delete(workspaceVersions).where(inArray(workspaceVersions.id, idsToDelete));
}
async function listVersions(userId, workspaceId, db = getDb()) {
  await assertWorkspaceOwned2(db, userId, workspaceId);
  return db.select({
    id: workspaceVersions.id,
    workspaceId: workspaceVersions.workspaceId,
    createdBy: workspaceVersions.createdBy,
    versionNumber: workspaceVersions.versionNumber,
    label: workspaceVersions.label,
    isAuto: workspaceVersions.isAuto,
    thumbnail: workspaceVersions.thumbnail,
    elementCount: workspaceVersions.elementCount,
    createdAt: workspaceVersions.createdAt
  }).from(workspaceVersions).where(eq5(workspaceVersions.workspaceId, workspaceId)).orderBy(desc(workspaceVersions.versionNumber));
}
async function getVersionScene(userId, workspaceId, versionId, db = getDb()) {
  await assertWorkspaceOwned2(db, userId, workspaceId);
  const [version] = await db.select().from(workspaceVersions).where(
    and5(
      eq5(workspaceVersions.id, versionId),
      eq5(workspaceVersions.workspaceId, workspaceId)
    )
  ).limit(1);
  if (!version) {
    throw new NotFoundError("Version");
  }
  return version;
}
async function createNamedVersion(userId, workspaceId, input, db = getDb()) {
  await assertWorkspaceOwned2(db, userId, workspaceId);
  const trimmedLabel = input.label.trim();
  if (!trimmedLabel) {
    throw new ValidationError("Snapshot label is required");
  }
  const nextVersion = await getNextVersionNumber(db, workspaceId);
  const [created] = await db.insert(workspaceVersions).values({
    workspaceId,
    createdBy: userId,
    versionNumber: nextVersion,
    label: trimmedLabel,
    isAuto: false,
    sceneData: input.sceneData,
    thumbnail: input.thumbnail ?? null,
    elementCount: input.elementCount
  }).returning({
    id: workspaceVersions.id,
    workspaceId: workspaceVersions.workspaceId,
    createdBy: workspaceVersions.createdBy,
    versionNumber: workspaceVersions.versionNumber,
    label: workspaceVersions.label,
    isAuto: workspaceVersions.isAuto,
    thumbnail: workspaceVersions.thumbnail,
    elementCount: workspaceVersions.elementCount,
    createdAt: workspaceVersions.createdAt
  });
  return created;
}
async function maybeCreateAutoSnapshot(input, db = getDb()) {
  const [latest] = await db.select({
    createdAt: workspaceVersions.createdAt,
    elementCount: workspaceVersions.elementCount
  }).from(workspaceVersions).where(eq5(workspaceVersions.workspaceId, input.workspaceId)).orderBy(desc(workspaceVersions.createdAt)).limit(1);
  if (latest) {
    const elapsedMs = Date.now() - latest.createdAt.getTime();
    if (elapsedMs < AUTO_SNAPSHOT_INTERVAL_MS) {
      return;
    }
  }
  const nextVersion = await getNextVersionNumber(db, input.workspaceId);
  await db.insert(workspaceVersions).values({
    workspaceId: input.workspaceId,
    createdBy: input.userId,
    versionNumber: nextVersion,
    label: input.label ?? null,
    isAuto: true,
    sceneData: input.sceneData,
    thumbnail: input.thumbnail ?? null,
    elementCount: input.elementCount
  });
  await pruneOldAutoSnapshots(db, input.workspaceId);
}
async function restoreVersion(userId, workspaceId, versionId, db = getDb()) {
  return db.transaction(async (tx) => {
    const workspace = await assertWorkspaceOwned2(tx, userId, workspaceId);
    const [target] = await tx.select().from(workspaceVersions).where(
      and5(
        eq5(workspaceVersions.id, versionId),
        eq5(workspaceVersions.workspaceId, workspaceId)
      )
    ).limit(1);
    if (!target) {
      throw new NotFoundError("Version");
    }
    const backupVersionNumber = await getNextVersionNumber(tx, workspaceId);
    await tx.insert(workspaceVersions).values({
      workspaceId,
      createdBy: userId,
      versionNumber: backupVersionNumber,
      label: `Backup before restore to v${target.versionNumber}`,
      isAuto: false,
      sceneData: workspace.sceneData,
      thumbnail: workspace.thumbnail,
      elementCount: workspace.elementCount
    });
    const now = /* @__PURE__ */ new Date();
    const [restored] = await tx.update(workspaces).set({
      sceneData: target.sceneData,
      elementCount: target.elementCount,
      thumbnail: target.thumbnail ?? workspace.thumbnail,
      lastSavedAt: now,
      updatedAt: now
    }).where(and5(eq5(workspaces.id, workspaceId), eq5(workspaces.userId, userId))).returning();
    return restored;
  });
}
async function deleteVersion(userId, workspaceId, versionId, db = getDb()) {
  await assertWorkspaceOwned2(db, userId, workspaceId);
  const deleted = await db.delete(workspaceVersions).where(
    and5(
      eq5(workspaceVersions.id, versionId),
      eq5(workspaceVersions.workspaceId, workspaceId)
    )
  ).returning({ id: workspaceVersions.id });
  if (deleted.length === 0) {
    throw new NotFoundError("Version");
  }
}

// server/services/workspaceService.ts
var WORKSPACE_METADATA_COLUMNS = {
  id: workspaces.id,
  userId: workspaces.userId,
  folderId: workspaces.folderId,
  name: workspaces.name,
  presentationOrder: workspaces.presentationOrder,
  thumbnail: workspaces.thumbnail,
  elementCount: workspaces.elementCount,
  shareToken: workspaces.shareToken,
  isPublic: workspaces.isPublic,
  lastSavedAt: workspaces.lastSavedAt,
  deletedAt: workspaces.deletedAt,
  createdAt: workspaces.createdAt,
  updatedAt: workspaces.updatedAt
};
function generateShareToken() {
  return crypto.randomBytes(18).toString("base64url");
}
function countNonDeletedElements(elements) {
  return elements.filter(
    (el) => typeof el === "object" && el !== null && el.isDeleted !== true
  ).length;
}
async function assertFolderAccessible(db, userId, folderId) {
  const [folder] = await db.select({ id: folders.id }).from(folders).where(and6(eq6(folders.id, folderId), eq6(folders.userId, userId))).limit(1);
  if (!folder) {
    throw new NotFoundError("Folder");
  }
}
async function assertWorkspaceOwner(userId, workspaceId, db = getDb()) {
  const [workspace] = await db.select().from(workspaces).where(and6(eq6(workspaces.id, workspaceId), eq6(workspaces.userId, userId))).limit(1);
  if (!workspace) {
    throw new NotFoundError("Workspace");
  }
  return workspace;
}
async function listWorkspaces(userId, filter = {}, db = getDb()) {
  const conditions = [eq6(workspaces.userId, userId)];
  if (filter.trash) {
    conditions.push(isNotNull(workspaces.deletedAt));
  } else {
    conditions.push(isNull(workspaces.deletedAt));
  }
  if (filter.folderId === "uncategorized") {
    conditions.push(isNull(workspaces.folderId));
  } else if (filter.folderId) {
    conditions.push(eq6(workspaces.folderId, filter.folderId));
  }
  if (filter.query?.trim()) {
    conditions.push(ilike(workspaces.name, `%${filter.query.trim()}%`));
  }
  const orderBy = filter.sort === "name" ? [asc3(workspaces.name)] : [desc2(workspaces.updatedAt)];
  return db.select(WORKSPACE_METADATA_COLUMNS).from(workspaces).where(and6(...conditions)).orderBy(...orderBy);
}
async function createWorkspace(userId, input, db = getDb()) {
  const trimmedName = input.name.trim();
  if (!trimmedName) {
    throw new ValidationError("Workspace name is required");
  }
  if (input.folderId) {
    await assertFolderAccessible(db, userId, input.folderId);
  }
  const sceneData = input.sceneData ?? { elements: [], appState: {} };
  const elementCount = countNonDeletedElements(sceneData.elements);
  const [created] = await db.insert(workspaces).values({
    userId,
    folderId: input.folderId ?? null,
    name: trimmedName,
    sceneData,
    presentationOrder: input.presentationOrder ?? [],
    thumbnail: input.thumbnail ?? null,
    elementCount
  }).returning(WORKSPACE_METADATA_COLUMNS);
  return created;
}
async function getWorkspaceWithFiles(userId, workspaceId, db = getDb()) {
  const workspace = await assertWorkspaceOwner(userId, workspaceId, db);
  const files = await listWorkspaceFiles(workspaceId, db);
  return {
    id: workspace.id,
    folderId: workspace.folderId,
    name: workspace.name,
    presentationOrder: workspace.presentationOrder,
    thumbnail: workspace.thumbnail,
    elementCount: workspace.elementCount,
    shareToken: workspace.shareToken,
    isPublic: workspace.isPublic,
    lastSavedAt: workspace.lastSavedAt,
    deletedAt: workspace.deletedAt,
    createdAt: workspace.createdAt,
    updatedAt: workspace.updatedAt,
    scene: workspace.sceneData,
    files
  };
}
async function saveWorkspace(userId, workspaceId, input, db = getDb()) {
  const existing = await assertWorkspaceOwner(userId, workspaceId, db);
  if (existing.deletedAt) {
    throw new ValidationError("Cannot save a workspace that is in Trash");
  }
  const now = /* @__PURE__ */ new Date();
  const elementCount = countNonDeletedElements(input.sceneData.elements);
  const nextName = input.name?.trim() || existing.name;
  const [updated] = await db.update(workspaces).set({
    name: nextName,
    sceneData: input.sceneData,
    ...input.presentationOrder !== void 0 ? { presentationOrder: input.presentationOrder } : {},
    ...input.thumbnail !== void 0 ? { thumbnail: input.thumbnail } : {},
    elementCount,
    lastSavedAt: now,
    updatedAt: now
  }).where(and6(eq6(workspaces.id, workspaceId), eq6(workspaces.userId, userId))).returning(WORKSPACE_METADATA_COLUMNS);
  await maybeCreateAutoSnapshot(
    {
      workspaceId,
      userId,
      isAuto: true,
      sceneData: input.sceneData,
      thumbnail: input.thumbnail ?? existing.thumbnail,
      elementCount
    },
    db
  );
  return updated;
}
async function updateWorkspaceMeta(userId, workspaceId, patch, db = getDb()) {
  const existing = await assertWorkspaceOwner(userId, workspaceId, db);
  const updateSet = {
    updatedAt: /* @__PURE__ */ new Date()
  };
  if (patch.name !== void 0) {
    const trimmed = patch.name.trim();
    if (!trimmed) {
      throw new ValidationError("Workspace name cannot be empty");
    }
    updateSet.name = trimmed;
  }
  if (patch.folderId !== void 0) {
    if (patch.folderId !== null) {
      await assertFolderAccessible(db, userId, patch.folderId);
    }
    updateSet.folderId = patch.folderId;
  }
  if (patch.restore) {
    updateSet.deletedAt = null;
  }
  if (patch.isPublic !== void 0) {
    updateSet.isPublic = patch.isPublic;
    if (patch.isPublic && !existing.shareToken) {
      updateSet.shareToken = generateShareToken();
    }
  }
  if (patch.regenerateShareToken) {
    updateSet.shareToken = generateShareToken();
  }
  const [updated] = await db.update(workspaces).set(updateSet).where(and6(eq6(workspaces.id, workspaceId), eq6(workspaces.userId, userId))).returning(WORKSPACE_METADATA_COLUMNS);
  return updated;
}
async function deleteWorkspace(userId, workspaceId, options = {}, db = getDb()) {
  await assertWorkspaceOwner(userId, workspaceId, db);
  if (options.permanent) {
    await db.delete(workspaces).where(
      and6(eq6(workspaces.id, workspaceId), eq6(workspaces.userId, userId))
    );
    return;
  }
  await db.update(workspaces).set({ deletedAt: /* @__PURE__ */ new Date(), updatedAt: /* @__PURE__ */ new Date(), isPublic: false }).where(and6(eq6(workspaces.id, workspaceId), eq6(workspaces.userId, userId)));
}
async function getSharedWorkspaceByToken(token, db = getDb()) {
  const [workspace] = await db.select().from(workspaces).where(
    and6(
      eq6(workspaces.shareToken, token),
      eq6(workspaces.isPublic, true),
      isNull(workspaces.deletedAt)
    )
  ).limit(1);
  if (!workspace) {
    throw new NotFoundError("Shared workspace");
  }
  const files = await listWorkspaceFiles(workspace.id, db);
  return {
    id: workspace.id,
    name: workspace.name,
    presentationOrder: workspace.presentationOrder,
    updatedAt: workspace.updatedAt,
    scene: workspace.sceneData,
    files
  };
}
async function duplicateSharedWorkspace(userId, token, db = getDb()) {
  const shared = await getSharedWorkspaceByToken(token, db);
  return db.transaction(async (tx) => {
    const [copied] = await tx.insert(workspaces).values({
      userId,
      name: `${shared.name} (Copy)`,
      sceneData: shared.scene,
      presentationOrder: shared.presentationOrder,
      elementCount: countNonDeletedElements(shared.scene.elements)
    }).returning(WORKSPACE_METADATA_COLUMNS);
    if (shared.files.length > 0) {
      await tx.insert(workspaceFiles).values(
        shared.files.map((file) => ({
          workspaceId: copied.id,
          id: file.id,
          mimeType: file.mimeType,
          dataUrl: file.dataUrl,
          blobUrl: file.blobUrl,
          sizeBytes: file.sizeBytes
        }))
      );
    }
    return copied;
  });
}

// server/routes/share.ts
function createShareRoutes() {
  const router = new Hono4();
  router.get("/:token", async (c) => {
    const shared = await getSharedWorkspaceByToken(c.req.param("token"));
    return c.json(shared);
  });
  router.post("/:token/duplicate", requireAuth, async (c) => {
    const user2 = c.get("user");
    const duplicated = await duplicateSharedWorkspace(
      user2.id,
      c.req.param("token")
    );
    return c.json(duplicated, 201);
  });
  return router;
}

// server/routes/versions.ts
import { Hono as Hono5 } from "hono";
import { z as z4 } from "zod";
var createVersionSchema = z4.object({
  label: z4.string().trim().min(1).max(160),
  elements: z4.array(z4.unknown()),
  appState: z4.record(z4.string(), z4.unknown()),
  thumbnail: z4.string().max(4e5).nullable().optional()
});
function countNonDeletedElements2(elements) {
  return elements.filter(
    (el) => typeof el === "object" && el !== null && el.isDeleted !== true
  ).length;
}
function createVersionRoutes() {
  const router = new Hono5();
  router.use("*", requireAuth);
  router.get("/:id/versions", async (c) => {
    const user2 = c.get("user");
    const versions = await listVersions(user2.id, c.req.param("id"));
    return c.json(versions);
  });
  router.post("/:id/versions", async (c) => {
    const user2 = c.get("user");
    const body = createVersionSchema.parse(await c.req.json());
    const created = await createNamedVersion(user2.id, c.req.param("id"), {
      label: body.label,
      sceneData: {
        elements: body.elements,
        appState: body.appState
      },
      thumbnail: body.thumbnail,
      elementCount: countNonDeletedElements2(body.elements)
    });
    return c.json(created, 201);
  });
  router.get("/:id/versions/:versionId", async (c) => {
    const user2 = c.get("user");
    const version = await getVersionScene(
      user2.id,
      c.req.param("id"),
      c.req.param("versionId")
    );
    return c.json(version);
  });
  router.post("/:id/versions/:versionId/restore", async (c) => {
    const user2 = c.get("user");
    const restored = await restoreVersion(
      user2.id,
      c.req.param("id"),
      c.req.param("versionId")
    );
    return c.json(restored);
  });
  router.delete("/:id/versions/:versionId", async (c) => {
    const user2 = c.get("user");
    await deleteVersion(user2.id, c.req.param("id"), c.req.param("versionId"));
    return c.json({ success: true });
  });
  return router;
}

// server/routes/workspaces.ts
import { Hono as Hono6 } from "hono";
import { z as z5 } from "zod";
var scenePayloadSchema = z5.object({
  elements: z5.array(z5.unknown()),
  appState: z5.record(z5.string(), z5.unknown())
});
var createWorkspaceSchema = z5.object({
  name: z5.string().trim().min(1).max(200),
  folderId: z5.string().uuid().nullable().optional(),
  sceneData: scenePayloadSchema.optional(),
  presentationOrder: z5.array(z5.string()).optional(),
  thumbnail: z5.string().max(4e5).nullable().optional()
});
var saveWorkspaceSchema = z5.object({
  name: z5.string().trim().min(1).max(200).optional(),
  elements: z5.array(z5.unknown()),
  appState: z5.record(z5.string(), z5.unknown()),
  presentationOrder: z5.array(z5.string()).optional(),
  thumbnail: z5.string().max(4e5).nullable().optional()
});
var updateMetaSchema = z5.object({
  name: z5.string().trim().min(1).max(200).optional(),
  folderId: z5.string().uuid().nullable().optional(),
  isPublic: z5.boolean().optional(),
  regenerateShareToken: z5.boolean().optional(),
  restore: z5.boolean().optional()
});
var uploadFileSchema = z5.object({
  mimeType: z5.string().min(1).max(120),
  dataUrl: z5.string().min(1)
});
function createWorkspaceRoutes() {
  const router = new Hono6();
  router.use("*", requireAuth);
  router.get("/", async (c) => {
    const user2 = c.get("user");
    const folderId = c.req.query("folderId") || void 0;
    const query = c.req.query("q") || void 0;
    const sortParam = c.req.query("sort");
    const sort = sortParam === "name" ? "name" : "updatedAt";
    const trash = c.req.query("trash") === "true";
    const items = await listWorkspaces(user2.id, {
      folderId,
      query,
      sort,
      trash
    });
    return c.json(items);
  });
  router.post("/", async (c) => {
    const user2 = c.get("user");
    const body = createWorkspaceSchema.parse(await c.req.json());
    const created = await createWorkspace(user2.id, body);
    return c.json(created, 201);
  });
  router.get("/:id", async (c) => {
    const user2 = c.get("user");
    const workspace = await getWorkspaceWithFiles(user2.id, c.req.param("id"));
    return c.json(workspace);
  });
  router.put("/:id", async (c) => {
    const user2 = c.get("user");
    const body = saveWorkspaceSchema.parse(await c.req.json());
    const updated = await saveWorkspace(user2.id, c.req.param("id"), {
      name: body.name,
      sceneData: {
        elements: body.elements,
        appState: body.appState
      },
      presentationOrder: body.presentationOrder,
      thumbnail: body.thumbnail
    });
    return c.json(updated);
  });
  router.patch("/:id", async (c) => {
    const user2 = c.get("user");
    const body = updateMetaSchema.parse(await c.req.json());
    const updated = await updateWorkspaceMeta(user2.id, c.req.param("id"), body);
    return c.json(updated);
  });
  router.delete("/:id", async (c) => {
    const user2 = c.get("user");
    const permanent = c.req.query("permanent") === "true";
    await deleteWorkspace(user2.id, c.req.param("id"), { permanent });
    return c.json({ success: true });
  });
  router.put("/:id/files/:fileId", async (c) => {
    const user2 = c.get("user");
    const workspaceId = c.req.param("id");
    const fileId = c.req.param("fileId");
    await assertWorkspaceOwner(user2.id, workspaceId);
    const body = uploadFileSchema.parse(await c.req.json());
    const saved = await saveWorkspaceFile({
      workspaceId,
      fileId,
      mimeType: body.mimeType,
      dataUrl: body.dataUrl
    });
    return c.json(saved);
  });
  router.get("/:id/files/:fileId", async (c) => {
    const user2 = c.get("user");
    const workspaceId = c.req.param("id");
    const fileId = c.req.param("fileId");
    await assertWorkspaceOwner(user2.id, workspaceId);
    const file = await getWorkspaceFile(workspaceId, fileId);
    return c.json(file);
  });
  return router;
}

// server/app.ts
function createApp() {
  const app2 = new Hono7().basePath("/api");
  app2.use(
    "*",
    cors({
      origin: (origin) => origin || "*",
      credentials: true,
      allowHeaders: ["Content-Type", "Authorization"],
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      exposeHeaders: ["X-Ratelimit-Limit", "X-Ratelimit-Remaining"]
    })
  );
  app2.onError((err, c) => {
    if (err instanceof RateLimitError) {
      c.header("X-Ratelimit-Limit", String(err.limit));
      c.header("X-Ratelimit-Remaining", String(err.remaining));
      return c.json(
        { error: err.message, code: err.code, statusCode: 429 },
        429
      );
    }
    if (err instanceof AppError) {
      return c.json(
        {
          error: err.message,
          code: err.code,
          statusCode: err.statusCode
        },
        err.statusCode
      );
    }
    if (err instanceof ZodError) {
      return c.json(
        {
          error: "Invalid request payload",
          code: "VALIDATION_ERROR",
          details: err.issues
        },
        400
      );
    }
    console.error("[api] Unhandled error:", err);
    return c.json(
      {
        error: "Internal server error",
        message: process.env.NODE_ENV !== "production" && err instanceof Error ? err.message : void 0
      },
      500
    );
  });
  app2.get("/health", (c) => {
    return c.json({ status: "ok", runtime: "hono" });
  });
  app2.all("/auth/*", (c) => {
    return getAuth().handler(c.req.raw);
  });
  app2.route("/folders", createFolderRoutes());
  app2.route("/workspaces", createWorkspaceRoutes());
  app2.route("/workspaces", createCommentRoutes());
  app2.route("/workspaces", createVersionRoutes());
  app2.route("/share", createShareRoutes());
  app2.route("/v1/ai", createAiRoutes());
  return app2;
}

// server/vercel.ts
var app = createApp();
var vercel_default = {
  fetch(request) {
    return app.fetch(request);
  }
};
export {
  vercel_default as default
};
