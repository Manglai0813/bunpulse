import { describe, expect, test } from "bun:test";
import { createApiApp } from "../../apps/api/src/app";
import type { BootstrapRuntime } from "../../apps/api/src/bootstrapRuntime";
import type { ApiConfig } from "../../apps/api/src/config";
import { ConnectionManager } from "../../apps/api/src/ws/connectionManager";
import type { createWsRuntime } from "../../apps/api/src/ws/wsRuntime";
import { buildApiSuccessResponse } from "../../packages/shared/src";

const config: ApiConfig = {
  port: 3000,
  databaseUrl: null,
  redisUrl: null,
  webOrigin: "http://localhost:5173",
  bootstrapRequireRedis: false,
};

const createRuntime = (): BootstrapRuntime => ({
  db: null,
  closeDatabase: null,
  redis: null,
  redisSubscriber: null,
  bootstrapConfigError: null,
  allowedSymbols: new Set(["BTCUSDT", "ETHUSDT"]),
  emptyBootstrapResponse: buildApiSuccessResponse({
    symbols: [],
    snapshots: [],
  }),
});

const createTestWsRuntime = (): ReturnType<typeof createWsRuntime> => ({
  connectionManager: new ConnectionManager({
    onFirstSubscribe: () => {},
    onLastUnsubscribe: () => {},
    isSymbolAllowed: (symbol) => symbol === "BTCUSDT" || symbol === "ETHUSDT",
  }),
  cleanupTimer: setInterval(() => {}, 60_000),
});

describe("createApiApp", () => {
  test("主要HTTPルートを同じapp上で処理する", async () => {
    const runtime = createRuntime();
    const wsRuntime = createTestWsRuntime();
    const app = createApiApp({
      config,
      runtime,
      wsRuntime,
    });

    const health = await app.handle(new Request("http://localhost/health"));
    const ready = await app.handle(new Request("http://localhost/ready"));
    const status = await app.handle(new Request("http://localhost/api/v1/system/status"));
    const bootstrap = await app.handle(new Request("http://localhost/api/v1/market/bootstrap"));

    expect(health.status).toBe(200);
    expect(ready.status).toBe(200);
    expect(status.status).toBe(200);
    expect(bootstrap.status).toBe(200);
    expect(await bootstrap.json()).toEqual({
      success: true,
      data: {
        symbols: [],
        snapshots: [],
      },
    });

    clearInterval(wsRuntime.cleanupTimer);
  });

  test("CORSヘッダーは設定済みoriginだけを返す", async () => {
    const runtime = createRuntime();
    const wsRuntime = createTestWsRuntime();
    const app = createApiApp({
      config,
      runtime,
      wsRuntime,
    });

    const response = await app.handle(
      new Request("http://localhost/api/v1/market/bootstrap", {
        headers: {
          Origin: "http://evil.example",
        },
      }),
    );

    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:5173");
    expect(response.headers.get("Access-Control-Allow-Origin")).not.toBe("http://evil.example");

    clearInterval(wsRuntime.cleanupTimer);
  });

  test("bootstrap preflightは限定されたCORSメソッドを返す", async () => {
    const runtime = createRuntime();
    const wsRuntime = createTestWsRuntime();
    const app = createApiApp({
      config,
      runtime,
      wsRuntime,
    });

    const response = await app.handle(
      new Request("http://localhost/api/v1/market/bootstrap", {
        method: "OPTIONS",
      }),
    );

    expect(response.status).toBe(204);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("http://localhost:5173");
    expect(response.headers.get("Access-Control-Allow-Methods")).toBe("GET,OPTIONS");
    expect(response.headers.get("Access-Control-Allow-Headers")).toBe("Content-Type");

    clearInterval(wsRuntime.cleanupTimer);
  });
});
