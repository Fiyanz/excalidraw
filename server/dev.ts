/* eslint-disable no-console */
import { serve } from "@hono/node-server";

import { createApp } from "./app";
import { loadServerEnv } from "./loadEnv";

loadServerEnv();

const port = parseInt(process.env.API_PORT || "3002", 10);
const app = createApp();

serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`API server listening on http://localhost:${info.port}`);
  },
);
