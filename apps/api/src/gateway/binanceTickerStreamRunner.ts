import { publishSourceStatus, publishTickerForSymbol } from "@bunpulse/redis";
import { closeBootstrapRuntime, createBootstrapRuntime } from "../bootstrapRuntime";
import { loadApiConfig } from "../config";
import { createScopedLogger } from "../logger";
import { startTickerSourceLock } from "../routing/tickerSourceLock";
import { TickerThrottler } from "../routing/tickerThrottler";
import { BinanceTickerStream } from "./binanceTickerStream";

const logger = createScopedLogger("binance");
const config = loadApiConfig(process.env);
const runtime = await createBootstrapRuntime(config);
const redis = runtime.redis;

if (!redis) {
  logger.error("binance_stream_redis_required");
  await closeBootstrapRuntime(runtime);
  process.exit(1);
}

redis.on("error", (error) => logger.error({ err: error }, "binance_stream_redis_error"));

const symbols = Array.from(runtime.allowedSymbols);

const throttler = new TickerThrottler(500, async (snapshot) => {
  await publishTickerForSymbol(redis, snapshot.symbol, snapshot);
});

const stream = new BinanceTickerStream({
  symbols,
  logger,
  onSnapshot: (snapshot) => {
    throttler.update(snapshot);
  },
  onStatus: async (status) => {
    await publishSourceStatus(redis, status);
  },
});

const sourceLock = await startTickerSourceLock({
  redis,
  source: "binance",
  logger,
  onLost: async () => {
    stream.stop();
    throttler.stop();
    await closeBootstrapRuntime(runtime);
    process.exit(1);
  },
});

if (!sourceLock) {
  await closeBootstrapRuntime(runtime);
  process.exit(1);
}

throttler.start();
stream.start();
logger.info({ symbolCount: symbols.length }, "binance_stream_started");

const shutdown = async (signal: string) => {
  logger.info({ signal }, "binance_stream_shutdown_started");
  stream.stop();
  throttler.stop();
  await sourceLock.stop();
  await closeBootstrapRuntime(runtime);
  logger.info({ signal }, "binance_stream_shutdown_completed");
  process.exit(0);
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
