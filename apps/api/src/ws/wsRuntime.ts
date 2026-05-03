import { type MarketSymbol, serverEventSchema, toTickerChannel } from "@bunpulse/shared";
import type { ServerWebSocket } from "bun";
import type { BootstrapRuntime } from "../bootstrapRuntime";
import { type AppLogger, createScopedLogger } from "../logger";
import { ConnectionManager } from "./connectionManager";

export const staleClientTimeoutMs = 90_000;
export const staleClientCleanupIntervalMs = 30_000;

export type WsRuntimeOptions = {
  setIntervalFn: typeof setInterval;
  logger: AppLogger;
};

const defaultWsRuntimeOptions: WsRuntimeOptions = {
  setIntervalFn: setInterval,
  logger: createScopedLogger("ws"),
};

// WebSocket実行時依存を初期化する
export const createWsRuntime = (
  runtime: BootstrapRuntime,
  options: WsRuntimeOptions = defaultWsRuntimeOptions,
) => {
  const wsLogger = options.logger;
  const connectionManager = new ConnectionManager({
    onFirstSubscribe: async (symbol) => {
      await runtime.redisSubscriber?.subscribe(toTickerChannel(symbol));
      wsLogger.info({ symbol }, "ws_symbol_subscribed");
    },
    onLastUnsubscribe: async (symbol) => {
      await runtime.redisSubscriber?.unsubscribe(toTickerChannel(symbol));
      wsLogger.info({ symbol }, "ws_symbol_unsubscribed");
    },
    isSymbolAllowed: (symbol) => runtime.allowedSymbols.has(symbol),
  });

  runtime.redisSubscriber?.on("message", (_channel, message) => {
    let parsedJson: unknown;

    try {
      parsedJson = JSON.parse(message) as unknown;
    } catch {
      wsLogger.warn({ reason: "invalid_json" }, "ws_pubsub_message_ignored");
      return;
    }

    const parsedEvent = serverEventSchema.safeParse(parsedJson);
    if (!parsedEvent.success || parsedEvent.data.event !== "ticker_update") {
      wsLogger.warn({ reason: "invalid_event" }, "ws_pubsub_message_ignored");
      return;
    }

    void connectionManager.broadcast(parsedEvent.data.data.symbol, parsedEvent.data.data);
  });

  const cleanupTimer = options.setIntervalFn(() => {
    void connectionManager.cleanupStaleClients(Date.now(), staleClientTimeoutMs);
  }, staleClientCleanupIntervalMs);

  return {
    connectionManager,
    cleanupTimer,
  };
};

// WebSocket実行時のtimerを停止する
export const closeWsRuntime = (runtime: ReturnType<typeof createWsRuntime>) => {
  clearInterval(runtime.cleanupTimer);
};

// フレームワークソケットを生ソケットへ変換する
export const toClientSocket = (ws: unknown) => {
  const candidate = ws as { raw?: ServerWebSocket<unknown> };
  return candidate.raw ?? (ws as ServerWebSocket<unknown>);
};
