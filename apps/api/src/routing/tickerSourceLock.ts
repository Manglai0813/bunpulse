import {
  acquireTickerSourceLock,
  refreshTickerSourceLock,
  releaseTickerSourceLock,
} from "@bunpulse/redis";
import type { RedisClient } from "@bunpulse/redis";
import type { AppLogger } from "../logger";

export type TickerSource = "local" | "binance";

export type TickerSourceLock = {
  stop: () => Promise<void>;
};

export type TickerSourceLockOptions = {
  redis: RedisClient;
  source: TickerSource;
  logger: AppLogger;
  onLost: () => Promise<void> | void;
  refreshIntervalMs?: number;
};

const DEFAULT_REFRESH_INTERVAL_MS = 5000;

// ticker sourceの二重起動を防ぐ
export const startTickerSourceLock = async ({
  redis,
  source,
  logger,
  onLost,
  refreshIntervalMs = DEFAULT_REFRESH_INTERVAL_MS,
}: TickerSourceLockOptions): Promise<TickerSourceLock | null> => {
  const lockAcquired = await acquireTickerSourceLock(redis, source);
  if (!lockAcquired) {
    logger.error({ source }, "ticker_source_lock_failed");
    return null;
  }

  const lockTimer = setInterval(() => {
    void (async () => {
      const refreshed = await refreshTickerSourceLock(redis, source);
      if (!refreshed) {
        logger.error({ source }, "ticker_source_lock_lost");
        clearInterval(lockTimer);
        await onLost();
      }
    })();
  }, refreshIntervalMs);

  return {
    stop: async () => {
      clearInterval(lockTimer);
      await releaseTickerSourceLock(redis, source);
    },
  };
};
