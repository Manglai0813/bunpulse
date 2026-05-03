import {
  type DatabaseClient,
  createDatabaseRuntime,
  listActiveMarketSymbols,
} from "@bunpulse/database";
import { type RedisClient, createRedisClient } from "@bunpulse/redis";
import {
  type ApiErrorResponse,
  type BootstrapSuccessResponse,
  type MarketSymbol,
  buildApiErrorResponse,
} from "@bunpulse/shared";
import type { ApiConfig } from "./config";
import { listLocalMarketSymbols } from "./local/localSymbols";

export type BootstrapRuntimeDependencies = {
  createDatabaseRuntime: typeof createDatabaseRuntime;
  createRedisClient: typeof createRedisClient;
  listActiveMarketSymbols: typeof listActiveMarketSymbols;
  listLocalMarketSymbols: typeof listLocalMarketSymbols;
};

export type BootstrapRuntime = {
  db: DatabaseClient | null;
  closeDatabase: (() => Promise<void>) | null;
  redis: RedisClient | null;
  redisSubscriber: RedisClient | null;
  bootstrapConfigError: ApiErrorResponse | null;
  allowedSymbols: Set<MarketSymbol>;
  emptyBootstrapResponse: BootstrapSuccessResponse;
};

const defaultDependencies: BootstrapRuntimeDependencies = {
  createDatabaseRuntime,
  createRedisClient,
  listActiveMarketSymbols,
  listLocalMarketSymbols,
};

// bootstrap系依存を初期化する
export const createBootstrapRuntime = async (
  config: ApiConfig,
  dependencies: BootstrapRuntimeDependencies = defaultDependencies,
): Promise<BootstrapRuntime> => {
  const databaseRuntime = config.databaseUrl
    ? dependencies.createDatabaseRuntime(config.databaseUrl)
    : null;
  const db = databaseRuntime?.db ?? null;
  let redis: RedisClient | null = null;
  let redisSubscriber: RedisClient | null = null;
  let bootstrapConfigError: ApiErrorResponse | null = null;

  if (config.redisUrl) {
    try {
      redis = dependencies.createRedisClient(config.redisUrl);
      redisSubscriber = dependencies.createRedisClient(config.redisUrl);
    } catch {
      bootstrapConfigError = buildApiErrorResponse("CONFIG_INVALID", "REDIS_URL is invalid");
    }
  } else if (config.bootstrapRequireRedis) {
    bootstrapConfigError = buildApiErrorResponse(
      "CONFIG_INVALID",
      "REDIS_URL is required when BOOTSTRAP_REQUIRE_REDIS is true",
    );
  }

  const marketSymbols = db
    ? await dependencies.listActiveMarketSymbols(db)
    : await dependencies.listLocalMarketSymbols();
  const allowedSymbols = new Set<MarketSymbol>(marketSymbols.map((item) => item.symbol));

  return {
    db,
    closeDatabase: databaseRuntime?.close ?? null,
    redis,
    redisSubscriber,
    bootstrapConfigError,
    allowedSymbols,
    emptyBootstrapResponse: {
      success: true,
      data: {
        symbols: [],
        snapshots: [],
      },
    },
  };
};

// 実行時依存を停止する
export const closeBootstrapRuntime = async (runtime: BootstrapRuntime) => {
  await Promise.allSettled([
    runtime.closeDatabase?.(),
    runtime.redis?.quit(),
    runtime.redisSubscriber?.quit(),
  ]);
};
