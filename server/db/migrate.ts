/* eslint-disable no-console */
import path from "node:path";

import { migrate } from "drizzle-orm/node-postgres/migrator";

import { loadServerEnv } from "../loadEnv";

import { getDb, getPool } from "./index";

loadServerEnv();

async function main() {
  const db = getDb();
  const pool = getPool();
  try {
    await migrate(db, {
      migrationsFolder: path.resolve(process.cwd(), "server/db/migrations"),
    });
    console.log("Database migrations applied successfully");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Database migration failed:", error);
  process.exit(1);
});
