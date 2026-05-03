import {
  type MarketSymbol,
  SOURCE_STATUS_KEY,
  SYSTEM_CHANNEL,
  type ServerEvent,
  TICKER_SNAPSHOT_TTL_SECONDS,
  TICKER_SOURCE_LOCK_KEY,
  type TickerSnapshot,
  serverEventSchema,
  toTickerChannel,
  toTickerSnapshotKey,
} from "@bunpulse/shared";
import type { RedisClient } from "./client";

export const TICKER_SOURCE_LOCK_TTL_SECONDS = 15;

export const saveTickerSnapshot = async (redis: RedisClient, snapshot: TickerSnapshot) => {
  const key = toTickerSnapshotKey(snapshot.symbol);
  await redis.set(key, JSON.stringify(snapshot), "EX", TICKER_SNAPSHOT_TTL_SECONDS);
};

export const publishTickerSnapshot = async (redis: RedisClient, snapshot: TickerSnapshot) => {
  const channel = toTickerChannel(snapshot.symbol);
  const event: ServerEvent = {
    event: "ticker_update",
    data: snapshot,
  };

  await redis.publish(channel, JSON.stringify(event));
};

export const publishSourceStatus = async (
  redis: RedisClient,
  status: "up" | "down",
  timestamp = Date.now(),
) => {
  const event: ServerEvent = {
    event: "source_status",
    source: "binance",
    status,
    timestamp,
  };

  await redis.set(SOURCE_STATUS_KEY, JSON.stringify(event));
  await redis.publish(SYSTEM_CHANNEL, JSON.stringify(event));
};

export const getSourceStatus = async (redis: RedisClient) => {
  const rawValue = await redis.get(SOURCE_STATUS_KEY);
  if (!rawValue) return null;

  try {
    const parsedJson = JSON.parse(rawValue) as unknown;
    const parsedEvent = serverEventSchema.safeParse(parsedJson);
    if (!parsedEvent.success || parsedEvent.data.event !== "source_status") return null;
    return parsedEvent.data;
  } catch {
    return null;
  }
};

export const acquireTickerSourceLock = async (redis: RedisClient, source: "local" | "binance") => {
  const result = await redis.set(
    TICKER_SOURCE_LOCK_KEY,
    source,
    "EX",
    TICKER_SOURCE_LOCK_TTL_SECONDS,
    "NX",
  );

  return result === "OK";
};

export const refreshTickerSourceLock = async (redis: RedisClient, source: "local" | "binance") => {
  const currentSource = await redis.get(TICKER_SOURCE_LOCK_KEY);
  if (currentSource !== source) return false;

  await redis.expire(TICKER_SOURCE_LOCK_KEY, TICKER_SOURCE_LOCK_TTL_SECONDS);
  return true;
};

export const releaseTickerSourceLock = async (redis: RedisClient, source: "local" | "binance") => {
  const currentSource = await redis.get(TICKER_SOURCE_LOCK_KEY);
  if (currentSource !== source) return false;

  await redis.del(TICKER_SOURCE_LOCK_KEY);
  return true;
};

export const publishTickerForSymbol = async (
  redis: RedisClient,
  symbol: MarketSymbol,
  snapshot: TickerSnapshot,
) => {
  if (snapshot.symbol !== symbol) {
    throw new Error("symbol mismatch");
  }

  await saveTickerSnapshot(redis, snapshot);
  await publishTickerSnapshot(redis, snapshot);
};
