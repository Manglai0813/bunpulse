import { getSourceStatus } from "@bunpulse/redis";
import { buildApiSuccessResponse } from "@bunpulse/shared";
import type { BootstrapRuntime } from "../bootstrapRuntime";
import type { ApiConfig } from "../config";
import type { ConnectionManager } from "../ws/connectionManager";

export type SystemStatusDependencies = {
  config: ApiConfig;
  runtime: BootstrapRuntime;
  connectionManager: ConnectionManager;
};

// 内部状態を安全な範囲だけで返す
export const handleSystemStatusRequest = async ({
  config,
  runtime,
  connectionManager,
}: SystemStatusDependencies) => {
  const stats = connectionManager.getStats();
  const sourceStatus = runtime.redis ? await getSourceStatus(runtime.redis) : null;

  return buildApiSuccessResponse({
    wsClientCount: stats.clientCount,
    activeSymbolsCount: stats.activeSymbolCount,
    allowedSymbolsCount: runtime.allowedSymbols.size,
    databaseEnabled: Boolean(runtime.db),
    redisEnabled: Boolean(runtime.redis),
    redisSubscriberEnabled: Boolean(runtime.redisSubscriber),
    sourceStatus,
    bootstrapConfigError: runtime.bootstrapConfigError?.error.code ?? null,
    bootstrapRequireRedis: config.bootstrapRequireRedis,
  });
};
