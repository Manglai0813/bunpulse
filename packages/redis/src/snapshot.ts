import { type MarketSymbol, tickerSnapshotSchema, toTickerSnapshotKey } from "@bunpulse/shared";
import type { RedisClient } from "./client";

export const getTickerSnapshot = async (redis: RedisClient, symbol: MarketSymbol) => {
  const rawValue = await redis.get(toTickerSnapshotKey(symbol));
  if (!rawValue) return null;

  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(rawValue) as unknown;
  } catch {
    return null;
  }

  const parsedSnapshot = tickerSnapshotSchema.safeParse(parsedJson);
  if (!parsedSnapshot.success) return null;

  return parsedSnapshot.data;
};
