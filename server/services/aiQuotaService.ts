import { and, count, eq, gte } from "drizzle-orm";

import { getDb } from "../db";
import { aiUsageLogs } from "../db/schema";
import { RateLimitError } from "../errors/AppError";

import type { Database } from "../db";

export interface QuotaStatus {
  limit: number;
  remaining: number;
}

const DEFAULT_DAILY_LIMIT = 50;

export function getDailyAiLimit(): number {
  const parsed = parseInt(process.env.AI_DAILY_LIMIT_PER_USER || "", 10);
  if (Number.isFinite(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_DAILY_LIMIT;
}

function startOfUtcDay(date = new Date()): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export async function consumeAiQuota(
  userId: string,
  endpoint: string,
  model: string,
  db: Database = getDb(),
): Promise<QuotaStatus> {
  const limit = getDailyAiLimit();
  const since = startOfUtcDay();

  const [row] = await db
    .select({ total: count() })
    .from(aiUsageLogs)
    .where(
      and(eq(aiUsageLogs.userId, userId), gte(aiUsageLogs.createdAt, since)),
    );

  const used = Number(row?.total ?? 0);
  if (used >= limit) {
    throw new RateLimitError(limit, 0);
  }

  await db.insert(aiUsageLogs).values({
    userId,
    endpoint,
    model,
  });

  return {
    limit,
    remaining: Math.max(0, limit - used - 1),
  };
}
