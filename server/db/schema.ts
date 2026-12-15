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
  uuid,
} from "drizzle-orm/pg-core";

import type { AnyPgColumn } from "drizzle-orm/pg-core";

export interface WorkspaceScenePayload {
  elements: unknown[];
  appState: Record<string, unknown>;
}

// ============================================================================
// Better Auth Core Tables (Drizzle PG Adapter)
// ============================================================================

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("idx_session_user_id").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("idx_account_user_id").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
  },
  (table) => [index("idx_verification_identifier").on(table.identifier)],
);

// ============================================================================
// Application Tables (TiDB Cloud PostgreSQL-Compatible & TiKV-Safe: UUID PKs,
// standard composite B-tree indexes, no partial index WHERE clauses)
// ============================================================================

export const folders = pgTable(
  "folders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => folders.id, {
      onDelete: "cascade",
    }),
    name: text("name").notNull(),
    color: text("color"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_folders_user_parent").on(table.userId, table.parentId),
  ],
);

export const workspaces = pgTable(
  "workspaces",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    folderId: uuid("folder_id").references(() => folders.id, {
      onDelete: "set null",
    }),
    name: text("name").notNull(),
    sceneData: jsonb("scene_data")
      .$type<WorkspaceScenePayload>()
      .notNull()
      .default({ elements: [], appState: {} }),
    presentationOrder: jsonb("presentation_order")
      .$type<string[]>()
      .notNull()
      .default([]),
    thumbnail: text("thumbnail"),
    elementCount: integer("element_count").notNull().default(0),
    shareToken: text("share_token").unique(),
    isPublic: boolean("is_public").notNull().default(false),
    lastSavedAt: timestamp("last_saved_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_workspaces_user_list").on(
      table.userId,
      table.deletedAt,
      table.folderId,
      table.updatedAt,
    ),
  ],
);

export const workspaceFiles = pgTable(
  "workspace_files",
  {
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    id: text("id").notNull(),
    mimeType: text("mime_type").notNull(),
    dataUrl: text("data_url"),
    blobUrl: text("blob_url"),
    sizeBytes: integer("size_bytes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.workspaceId, table.id] }),
    index("idx_workspace_files_ws").on(table.workspaceId),
  ],
);

export const workspaceVersions = pgTable(
  "workspace_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    createdBy: text("created_by").references(() => user.id, {
      onDelete: "set null",
    }),
    versionNumber: integer("version_number").notNull(),
    label: text("label"),
    isAuto: boolean("is_auto").notNull().default(true),
    sceneData: jsonb("scene_data").$type<WorkspaceScenePayload>().notNull(),
    thumbnail: text("thumbnail"),
    elementCount: integer("element_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_versions_ws_created").on(table.workspaceId, table.createdAt),
    uniqueIndex("uq_versions_ws_num").on(
      table.workspaceId,
      table.versionNumber,
    ),
  ],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    authorId: text("author_id").references(() => user.id, {
      onDelete: "set null",
    }),
    authorName: text("author_name").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => comments.id, {
      onDelete: "cascade",
    }),
    sceneX: doublePrecision("scene_x"),
    sceneY: doublePrecision("scene_y"),
    elementId: text("element_id"),
    body: text("body").notNull(),
    resolved: boolean("resolved").notNull().default(false),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    resolvedBy: text("resolved_by").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_comments_ws_resolved").on(
      table.workspaceId,
      table.resolved,
      table.createdAt,
    ),
    index("idx_comments_parent").on(table.parentId),
  ],
);

export const aiUsageLogs = pgTable(
  "ai_usage_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_ai_usage_user_created").on(table.userId, table.createdAt),
  ],
);

// ============================================================================
// Relations
// ============================================================================

export const userRelations = relations(user, ({ many }) => ({
  folders: many(folders),
  workspaces: many(workspaces),
}));

export const folderRelations = relations(folders, ({ one, many }) => ({
  owner: one(user, { fields: [folders.userId], references: [user.id] }),
  parent: one(folders, {
    fields: [folders.parentId],
    references: [folders.id],
    relationName: "folderHierarchy",
  }),
  children: many(folders, { relationName: "folderHierarchy" }),
  workspaces: many(workspaces),
}));

export const workspaceRelations = relations(workspaces, ({ one, many }) => ({
  owner: one(user, { fields: [workspaces.userId], references: [user.id] }),
  folder: one(folders, {
    fields: [workspaces.folderId],
    references: [folders.id],
  }),
  files: many(workspaceFiles),
  versions: many(workspaceVersions),
  comments: many(comments),
}));

export const workspaceFileRelations = relations(workspaceFiles, ({ one }) => ({
  workspace: one(workspaces, {
    fields: [workspaceFiles.workspaceId],
    references: [workspaces.id],
  }),
}));

export const workspaceVersionRelations = relations(
  workspaceVersions,
  ({ one }) => ({
    workspace: one(workspaces, {
      fields: [workspaceVersions.workspaceId],
      references: [workspaces.id],
    }),
  }),
);

export const commentRelations = relations(comments, ({ one, many }) => ({
  workspace: one(workspaces, {
    fields: [comments.workspaceId],
    references: [workspaces.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
    relationName: "commentThread",
  }),
  replies: many(comments, { relationName: "commentThread" }),
}));
