import { describe, expect, test } from "bun:test";
import type { BootstrapRuntime } from "../../../apps/api/src/bootstrapRuntime";
import type { ApiConfig } from "../../../apps/api/src/config";
import { handleSystemStatusRequest } from "../../../apps/api/src/http/systemStatusRoute";
import { ConnectionManager } from "../../../apps/api/src/ws/connectionManager";
import { buildApiSuccessResponse } from "../../../packages/shared/src";

const config: ApiConfig = {
  port: 3000,
  databaseUrl: "postgres://bunpulse:db-password@localhost:5432/bunpulse",
  redisUrl: "redis://:redis-password@localhost:6379",
  webOrigin: "http://localhost:5173",
  bootstrapRequireRedis: true,
};

const createRuntime = (): BootstrapRuntime => ({
  db: null,
  closeDatabase: null,
  redis: {
    get: async () =>
      JSON.stringify({
        event: "source_status",
        source: "binance",
        status: "up",
        timestamp: 1713433821000,
      }),
  } as BootstrapRuntime["redis"],
  redisSubscriber: null,
  bootstrapConfigError: null,
  allowedSymbols: new Set(["BTCUSDT", "ETHUSDT"]),
  emptyBootstrapResponse: buildApiSuccessResponse({
    symbols: [],
    snapshots: [],
  }),
});

const createSocket = () => ({
  send: () => {},
  close: () => {},
});

describe("handleSystemStatusRequest", () => {
  test("機密情報を含めずに実行状態を返す", async () => {
    const connectionManager = new ConnectionManager({
      onFirstSubscribe: () => {},
      onLastUnsubscribe: () => {},
      isSymbolAllowed: (symbol) => symbol === "BTCUSDT",
    });
    const socket = createSocket();

    await connectionManager.addClient(socket);
    await connectionManager.subscribe(socket, "BTCUSDT");

    const response = await handleSystemStatusRequest({
      config,
      runtime: createRuntime(),
      connectionManager,
    });

    expect(response).toEqual({
      success: true,
      data: {
        wsClientCount: 1,
        activeSymbolsCount: 1,
        allowedSymbolsCount: 2,
        databaseEnabled: false,
        redisEnabled: true,
        redisSubscriberEnabled: false,
        sourceStatus: {
          event: "source_status",
          source: "binance",
          status: "up",
          timestamp: 1713433821000,
        },
        bootstrapConfigError: null,
        bootstrapRequireRedis: true,
      },
    });
    const serializedResponse = JSON.stringify(response);
    expect(serializedResponse).not.toContain("postgres://");
    expect(serializedResponse).not.toContain("redis://");
    expect(serializedResponse).not.toContain("db-password");
    expect(serializedResponse).not.toContain("redis-password");
  });
});
