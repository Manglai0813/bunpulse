import { buildApiSuccessResponse } from "@bunpulse/shared";
import type { BootstrapRuntime } from "../bootstrapRuntime";

export type HealthStatusDependencies = {
  runtime: BootstrapRuntime;
};

const getRedisStatus = (client: BootstrapRuntime["redis"]) => client?.status ?? null;

// 稼働状態を返す
export const handleHealthRequest = ({ runtime }: HealthStatusDependencies) =>
  buildApiSuccessResponse({
    ok: true,
    service: "bunpulse-api",
    databaseEnabled: Boolean(runtime.db),
    redisEnabled: Boolean(runtime.redis),
    redisStatus: getRedisStatus(runtime.redis),
    redisSubscriberEnabled: Boolean(runtime.redisSubscriber),
    redisSubscriberStatus: getRedisStatus(runtime.redisSubscriber),
    bootstrapConfigError: runtime.bootstrapConfigError?.error.code ?? null,
  });

// 依存状態を含むreadinessを返す
export const handleReadinessRequest = ({ runtime }: HealthStatusDependencies) => {
  const redisRequiredButMissing = Boolean(runtime.bootstrapConfigError);

  return buildApiSuccessResponse({
    ok: !redisRequiredButMissing,
    service: "bunpulse-api",
    databaseEnabled: Boolean(runtime.db),
    redisEnabled: Boolean(runtime.redis),
    redisStatus: getRedisStatus(runtime.redis),
    redisSubscriberEnabled: Boolean(runtime.redisSubscriber),
    redisSubscriberStatus: getRedisStatus(runtime.redisSubscriber),
    bootstrapConfigError: runtime.bootstrapConfigError?.error.code ?? null,
  });
};
