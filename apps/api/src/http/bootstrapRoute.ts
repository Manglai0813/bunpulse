import { listActiveMarketSymbols } from "@bunpulse/database";
import { getTickerSnapshot } from "@bunpulse/redis";
import { buildApiErrorResponse } from "@bunpulse/shared";
import type { BootstrapRuntime } from "../bootstrapRuntime";
import type { ApiConfig } from "../config";
import { listLocalMarketSymbols } from "../local/localSymbols";
import { buildBootstrapResponse } from "./bootstrapService";

const isRedisUnavailableError = (error: unknown) => {
  if (!(error instanceof Error)) return false;

  return (
    error.message.includes("ECONNREFUSED") ||
    error.message.includes("Connection is closed") ||
    error.message.includes("connect") ||
    error.message.includes("ready check failed")
  );
};

// bootstrap応答を構築する
export const handleBootstrapRequest = async (config: ApiConfig, runtime: BootstrapRuntime) => {
  if (runtime.bootstrapConfigError) {
    return runtime.bootstrapConfigError;
  }

  if (!runtime.redis) {
    if (config.bootstrapRequireRedis) {
      return buildApiErrorResponse(
        "REDIS_UNAVAILABLE",
        "Redis is unavailable for market bootstrap",
      );
    }

    return runtime.emptyBootstrapResponse;
  }

  const redis = runtime.redis;

  try {
    return await buildBootstrapResponse({
      listSymbols: () =>
        runtime.db ? listActiveMarketSymbols(runtime.db) : listLocalMarketSymbols(),
      getSnapshot: (symbol) => getTickerSnapshot(redis, symbol),
    });
  } catch (error) {
    if (isRedisUnavailableError(error)) {
      return buildApiErrorResponse(
        "REDIS_UNAVAILABLE",
        "Redis is unavailable for market bootstrap",
      );
    }

    return buildApiErrorResponse("BOOTSTRAP_LOAD_FAILED", "Failed to load market bootstrap");
  }
};
