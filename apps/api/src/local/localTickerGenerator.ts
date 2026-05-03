import { createRedisClient, publishTickerForSymbol } from "@bunpulse/redis";
import { type MarketSymbol, type TickerSnapshot, marketSymbolSchema } from "@bunpulse/shared";
import { createScopedLogger } from "../logger";
import { startTickerSourceLock } from "../routing/tickerSourceLock";
import { listLocalMarketSymbols } from "./localSymbols";

const localTickerLogger = createScopedLogger("local_ticker");

export type LocalTickerState = {
  symbol: MarketSymbol;
  price: number;
  changePercent: number;
  timestamp: number;
};

export type LocalTickerGeneratorOptions = {
  now?: () => number;
  random?: () => number;
};

const DEFAULT_BASE_PRICES: Record<string, number> = {
  BTCUSDT: 65000,
  ETHUSDT: 3200,
};

const toFixedPrice = (value: number) => value.toFixed(2);

const toFixedPercent = (value: number) => value.toFixed(2);

export const createInitialLocalTickerState = (
  symbol: string,
  options: LocalTickerGeneratorOptions = {},
): LocalTickerState | null => {
  const parsedSymbol = marketSymbolSchema.safeParse(symbol);
  if (!parsedSymbol.success) return null;

  const now = options.now ?? Date.now;
  const basePrice = DEFAULT_BASE_PRICES[parsedSymbol.data] ?? 100;

  return {
    symbol: parsedSymbol.data,
    price: basePrice,
    changePercent: 0,
    timestamp: now(),
  };
};

export const nextLocalTickerState = (
  state: LocalTickerState,
  options: LocalTickerGeneratorOptions = {},
): LocalTickerState => {
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const movement = (random() - 0.5) * 0.002;
  const nextPrice = Math.max(0.01, state.price * (1 + movement));
  const changePercent = ((nextPrice - state.price) / state.price) * 100;

  return {
    symbol: state.symbol,
    price: nextPrice,
    changePercent,
    timestamp: now(),
  };
};

export const toTickerSnapshot = (state: LocalTickerState): TickerSnapshot => ({
  symbol: state.symbol,
  price: toFixedPrice(state.price),
  changePercent: toFixedPercent(state.changePercent),
  timestamp: state.timestamp,
});

const runLocalTickerGenerator = async () => {
  const redis = createRedisClient();
  redis.on("error", (error) => localTickerLogger.error({ err: error }, "local_ticker_redis_error"));
  const sourceLock = await startTickerSourceLock({
    redis,
    source: "local",
    logger: localTickerLogger,
    onLost: async () => {
      await redis.quit();
      process.exit(1);
    },
  });

  if (!sourceLock) {
    await redis.quit();
    process.exit(1);
  }
  const symbols = await listLocalMarketSymbols();
  const states = new Map<MarketSymbol, LocalTickerState>();

  for (const item of symbols) {
    const state = createInitialLocalTickerState(item.symbol);
    if (state) {
      states.set(state.symbol, state);
    }
  }

  localTickerLogger.info({ symbolCount: states.size }, "local_ticker_started");

  setInterval(() => {
    void (async () => {
      try {
        for (const [symbol, state] of states) {
          const nextState = nextLocalTickerState(state);
          const snapshot = toTickerSnapshot(nextState);
          states.set(symbol, nextState);
          await publishTickerForSymbol(redis, symbol, snapshot);
        }
      } catch (error) {
        localTickerLogger.error({ err: error }, "local_ticker_publish_failed");
      }
    })();
  }, 500);

  const shutdown = async (signal: string) => {
    localTickerLogger.info({ signal }, "local_ticker_shutdown_started");
    await sourceLock.stop();
    await redis.quit();
    localTickerLogger.info({ signal }, "local_ticker_shutdown_completed");
    process.exit(0);
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
};

if (import.meta.main) {
  await runLocalTickerGenerator();
}
