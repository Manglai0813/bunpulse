import { describe, expect, test } from "bun:test";
import type { BootstrapRuntime } from "../../../apps/api/src/bootstrapRuntime";
import type { ApiConfig } from "../../../apps/api/src/config";
import { handleBootstrapRequest } from "../../../apps/api/src/http/bootstrapRoute";
import { buildApiErrorResponse, toTickerSnapshotKey } from "../../../packages/shared/src";

const baseConfig: ApiConfig = {
  port: 3000,
  databaseUrl: null,
  redisUrl: null,
  webOrigin: "http://localhost:5173",
  bootstrapRequireRedis: false,
};

const createRuntime = (overrides: Partial<BootstrapRuntime> = {}): BootstrapRuntime => ({
  db: null,
  closeDatabase: null,
  redis: null,
  redisSubscriber: null,
  bootstrapConfigError: null,
  allowedSymbols: new Set(["BTCUSDT", "ETHUSDT"]),
  emptyBootstrapResponse: {
    success: true,
    data: {
      symbols: [],
      snapshots: [],
    },
  },
  ...overrides,
});

describe("handleBootstrapRequest", () => {
  test("設定エラーを優先して返す", async () => {
    const response = await handleBootstrapRequest(
      baseConfig,
      createRuntime({
        bootstrapConfigError: buildApiErrorResponse("CONFIG_INVALID", "REDIS_URL is invalid"),
      }),
    );

    expect(response).toEqual(buildApiErrorResponse("CONFIG_INVALID", "REDIS_URL is invalid"));
  });

  test("Redis不要設定では空の成功応答を返す", async () => {
    const response = await handleBootstrapRequest(baseConfig, createRuntime());

    expect(response).toEqual({
      success: true,
      data: {
        symbols: [],
        snapshots: [],
      },
    });
  });

  test("Redis必須設定でRedisがなければREDIS_UNAVAILABLEを返す", async () => {
    const response = await handleBootstrapRequest(
      {
        ...baseConfig,
        bootstrapRequireRedis: true,
      },
      createRuntime(),
    );

    expect(response).toEqual(
      buildApiErrorResponse("REDIS_UNAVAILABLE", "Redis is unavailable for market bootstrap"),
    );
  });

  test("Redisのsnapshotからbootstrap成功応答を返す", async () => {
    const snapshot = {
      symbol: "BTCUSDT",
      price: "65069.35",
      changePercent: "1.23",
      timestamp: 1713433821000,
    };
    const redis = {
      get: async (key: string) =>
        key === toTickerSnapshotKey("BTCUSDT") ? JSON.stringify(snapshot) : null,
    };

    const response = await handleBootstrapRequest(
      baseConfig,
      createRuntime({
        redis: redis as BootstrapRuntime["redis"],
      }),
    );

    expect(response.success).toBe(true);
    if (!response.success) return;
    expect(response.data.symbols.map((item) => item.symbol)).toEqual([
      "BTCUSDT",
      "ETHUSDT",
      "BNBUSDT",
      "SOLUSDT",
      "XRPUSDT",
    ]);
    expect(response.data.snapshots).toEqual([snapshot]);
  });

  test("Redis接続系エラーはREDIS_UNAVAILABLEを返す", async () => {
    const redis = {
      get: async () => {
        throw new Error("ECONNREFUSED Redis is unavailable");
      },
    };

    const response = await handleBootstrapRequest(
      baseConfig,
      createRuntime({
        redis: redis as BootstrapRuntime["redis"],
      }),
    );

    expect(response).toEqual(
      buildApiErrorResponse("REDIS_UNAVAILABLE", "Redis is unavailable for market bootstrap"),
    );
  });

  test("未知の読込エラーはBOOTSTRAP_LOAD_FAILEDを返す", async () => {
    const redis = {
      get: async () => {
        throw new Error("unexpected bootstrap failure");
      },
    };

    const response = await handleBootstrapRequest(
      baseConfig,
      createRuntime({
        redis: redis as BootstrapRuntime["redis"],
      }),
    );

    expect(response).toEqual(
      buildApiErrorResponse("BOOTSTRAP_LOAD_FAILED", "Failed to load market bootstrap"),
    );
  });
});
