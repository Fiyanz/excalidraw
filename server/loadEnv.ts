import path from "node:path";

import dotenv from "dotenv";

export function loadServerEnv(): void {
  const mode =
    process.env.NODE_ENV === "production" ? "production" : "development";
  const cwd = process.cwd();

  const candidateFiles = [
    `.env.${mode}.local`,
    ".env.local",
    ".env",
    `.env.${mode}`,
  ];

  for (const filename of candidateFiles) {
    dotenv.config({
      path: path.resolve(cwd, filename),
      override: false,
    });
  }
}
