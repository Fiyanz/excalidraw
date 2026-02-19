export const config = {
  port: parseInt(process.env.PORT || "3002"),
  database: {
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT || "5432"),
    name: process.env.DB_NAME || "excalidraw_workspaces",
    user: process.env.DB_USER || "excalidraw",
    password: process.env.DB_PASSWORD || "excalidraw",
  },
};
