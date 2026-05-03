import { describe, expect, test } from "bun:test";
import type { BootstrapRuntime } from "../../../apps/api/src/bootstrapRuntime";
import { createWsRuntime } from "../../../apps/api/src/ws/wsRuntime";
import { buildApiSuccessResponse } from "../../../packages/shared/src";

type TestSocket = {
  sent: string[];
  close: () => void;
  send: (payload: string) => void;
};

const createSocket = (): TestSocket => ({
  sent: [],
  close: () => {},
  send(payload) {
    this.sent.push(payload);
  },
});

const createRuntime = (redisSubscriber: BootstrapRuntime["redisSubscriber"]): BootstrapRuntime => ({
  db: null,
  closeDatabase: null,
  redis: null,
  redisSubscriber,
  bootstrapConfigError: null,
  allowedSymbols: new Set(["BTCUSDT"]),
  emptyBootstrapResponse: buildApiSuccessResponse({
    symbols: [],
    snapshots: [],
  }),
});

const noopLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
  child: () => noopLogger,
};

describe("createWsRuntime", () => {
  test("最初の購読と最後の解除だけRedis PubSubへ反映する", async () => {
    const subscribedChannels: string[] = [];
    const unsubscribedChannels: string[] = [];
    const redisSubscriber = {
      subscribe: async (channel: string) => {
        subscribedChannels.push(channel);
      },
      unsubscribe: async (channel: string) => {
        unsubscribedChannels.push(channel);
      },
      on: () => redisSubscriber,
    };
    const socketA = createSocket();
    const socketB = createSocket();
    const { connectionManager } = createWsRuntime(createRuntime(redisSubscriber as never), {
      setIntervalFn: (() => 1) as typeof setInterval,
      logger: noopLogger,
    });

    await connectionManager.addClient(socketA);
    await connectionManager.addClient(socketB);
    await connectionManager.subscribe(socketA, "BTCUSDT");
    await connectionManager.subscribe(socketB, "BTCUSDT");
    await connectionManager.unsubscribe(socketA, "BTCUSDT");
    await connectionManager.unsubscribe(socketB, "BTCUSDT");

    expect(subscribedChannels).toEqual(["bunpulse:channel:ticker:BTCUSDT"]);
    expect(unsubscribedChannels).toEqual(["bunpulse:channel:ticker:BTCUSDT"]);
  });

  test("Redis PubSubのticker_updateを購読者へ配信する", async () => {
    let messageHandler: ((channel: string, message: string) => void) | null = null;
    const redisSubscriber = {
      subscribe: async () => {},
      unsubscribe: async () => {},
      on: (_eventName: string, handler: (channel: string, message: string) => void) => {
        messageHandler = handler;
        return redisSubscriber;
      },
    };
    const socket = createSocket();
    const { connectionManager } = createWsRuntime(createRuntime(redisSubscriber as never), {
      setIntervalFn: (() => 1) as typeof setInterval,
      logger: noopLogger,
    });

    await connectionManager.addClient(socket);
    await connectionManager.subscribe(socket, "BTCUSDT");
    messageHandler?.(
      "bunpulse:channel:ticker:BTCUSDT",
      JSON.stringify({
        event: "ticker_update",
        data: {
          symbol: "BTCUSDT",
          price: "65069.35",
          changePercent: "1.23",
          timestamp: 1713433821000,
        },
      }),
    );

    expect(JSON.parse(socket.sent[0] ?? "{}")).toEqual({
      event: "ticker_update",
      data: {
        symbol: "BTCUSDT",
        price: "65069.35",
        changePercent: "1.23",
        timestamp: 1713433821000,
      },
    });
  });
});
