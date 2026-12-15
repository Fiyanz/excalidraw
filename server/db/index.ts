import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

import type { NodePgDatabase } from "drizzle-orm/node-postgres";

export type Database = NodePgDatabase<typeof schema>;
export type DbExecutor =
  | Database
  | Parameters<Parameters<Database["transaction"]>[0]>[0];

let cachedPool: Pool | null = null;
let cachedDb: Database | null = null;

function isLocalConnection(connectionString: string): boolean {
  return (
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1")
  );
}

function buildSslConfig(connectionString: string): Pool["options"]["ssl"] {
  if (isLocalConnection(connectionString)) {
    return false;
  }

  const ca = process.env.DATABASE_SSL_CA?.trim();
  return {
    rejectUnauthorized: true,
    ...(ca ? { ca } : {}),
  };
}

export function getPool(): Pool {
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
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
    ssl: buildSslConfig(connectionString),
  });

  pool.on("error", (err) => {
    console.error("[db] Unexpected idle client error:", err);
  });

  cachedPool = pool;
  return pool;
}

export function getDb(): Database {
  if (cachedDb) {
    return cachedDb;
  }

  cachedDb = drizzle(getPool(), { schema });
  return cachedDb;
}
