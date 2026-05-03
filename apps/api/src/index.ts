import { createApiApp } from "./app";
import { closeBootstrapRuntime, createBootstrapRuntime } from "./bootstrapRuntime";
import { loadApiConfig } from "./config";
import { createScopedLogger } from "./logger";
import { closeWsRuntime, createWsRuntime } from "./ws/wsRuntime";

const apiLogger = createScopedLogger("api");
const redisLogger = createScopedLogger("redis");
const config = loadApiConfig(process.env);
const runtime = await createBootstrapRuntime(config);

// Redis接続状態を記録する
runtime.redis?.on("connect", () => redisLogger.info({ client: "command" }, "redis_connect"));
runtime.redis?.on("ready", () => redisLogger.info({ client: "command" }, "redis_ready"));
runtime.redis?.on("close", () => redisLogger.warn({ client: "command" }, "redis_close"));
runtime.redis?.on("reconnecting", () =>
  redisLogger.warn({ client: "command" }, "redis_reconnecting"),
);
runtime.redis?.on("error", (error) =>
  redisLogger.error({ client: "command", err: error }, "redis_error"),
);
runtime.redisSubscriber?.on("connect", () =>
  redisLogger.info({ client: "subscriber" }, "redis_connect"),
);
runtime.redisSubscriber?.on("ready", () =>
  redisLogger.info({ client: "subscriber" }, "redis_ready"),
);
runtime.redisSubscriber?.on("close", () =>
  redisLogger.warn({ client: "subscriber" }, "redis_close"),
);
runtime.redisSubscriber?.on("reconnecting", () =>
  redisLogger.warn({ client: "subscriber" }, "redis_reconnecting"),
);
runtime.redisSubscriber?.on("error", (error) =>
  redisLogger.error({ client: "subscriber", err: error }, "redis_error"),
);

const wsRuntime = createWsRuntime(runtime);
const app = createApiApp({
  config,
  runtime,
  wsRuntime,
}).listen(config.port);

apiLogger.info(
  {
    host: app.server?.hostname,
    port: app.server?.port,
    databaseEnabled: Boolean(runtime.db),
    redisEnabled: Boolean(runtime.redis),
    redisSubscriberEnabled: Boolean(runtime.redisSubscriber),
  },
  "api_started",
);

const shutdown = async (signal: string) => {
  apiLogger.info({ signal }, "api_shutdown_started");
  closeWsRuntime(wsRuntime);
  await closeBootstrapRuntime(runtime);
  app.server?.stop(true);
  apiLogger.info({ signal }, "api_shutdown_completed");
  process.exit(0);
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
