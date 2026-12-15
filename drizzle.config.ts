import { defineConfig } from "drizzle-kit";

import { loadServerEnv } from "./server/loadEnv";

loadServerEnv();

export default defineConfig({
  schema: "./server/db/schema.ts",
  out: "./server/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
  verbose: true,
  strict: true,
});
