/* eslint-disable no-console */
import { loadServerEnv } from "../loadEnv";

import { getPool } from "./index";

loadServerEnv();

async function main() {
  const pool = getPool();
  try {
    const result = await pool.query<{ version: string; now: string }>(
      "SELECT version() AS version, NOW()::text AS now",
    );
    const row = result.rows[0];
    console.log("Database connection OK");
    console.log("Server version:", row?.version);
    console.log("Server time:", row?.now);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Database check failed:", error);
  process.exit(1);
});
