import { describe, expect, test } from "bun:test";
import type { BootstrapRuntimeDependencies } from "../../apps/api/src/bootstrapRuntime";
import { createBootstrapRuntime } from "../../apps/api/src/bootstrapRuntime";
import type { ApiConfig } from "../../apps/api/src/config";

const baseConfig: ApiConfig = {
  port: 3000,
  databaseUrl: null,
  redisUrl: null,
  webOrigin: "http://localhost:5173",
  bootstrapRequireRedis: false,
};

const createDependencies = (
  overrides: Partial<BootstrapRuntimeDependencies> = {},
): BootstrapRuntimeDependencies => ({
  createDatabaseRuntime: (() => ({
    db: {},
    close: async () => {},
  })) as BootstrapRuntimeDependencies["createDatabaseRuntime"],
  createRedisClient: (() =>
    ({}) as ReturnType<
      BootstrapRuntimeDependencies["createRedisClient"]
    >) as BootstrapRuntimeDependencies["createRedisClient"],
  listActiveMarketSymbols: async () => [
    {
      symbol: "BTCUSDT",
      displayName: "Bitcoin",
    },
  ],
  listLocalMarketSymbols: async () => [
    {
      symbol: "ETHUSDT",
      displayName: "Ethereum",
    },
  ],
  ...overrides,
});

describe("createBootstrapRuntime", () => {
  test("DBがなければlocal symbolsを許可銘柄に使う", async () => {
    const runtime = await createBootstrapRuntime(baseConfig, createDependencies());

    expect(runtime.db).toBeNull();
    expect(runtime.closeDatabase).toBeNull();
    expect(runtime.allowedSymbols).toEqual(new Set(["ETHUSDT"]));
    expect(runtime.bootstrapConfigError).toBeNull();
  });

  test("DBがあればDB symbolsを許可銘柄に使う", async () => {
    const runtime = await createBootstrapRuntime(
      {
        ...baseConfig,
        databaseUrl: "postgres://example",
      },
      createDependencies(),
    );

    expect(runtime.db).not.toBeNull();
    expect(runtime.closeDatabase).not.toBeNull();
    expect(runtime.allowedSymbols).toEqual(new Set(["BTCUSDT"]));
  });

  test("Redis必須設定でURLがなければCONFIG_INVALIDを返す", async () => {
    const runtime = await createBootstrapRuntime(
      {
        ...baseConfig,
        bootstrapRequireRedis: true,
      },
      createDependencies(),
    );

    expect(runtime.bootstrapConfigError).toEqual({
      success: false,
      error: {
        code: "CONFIG_INVALID",
        message: "REDIS_URL is required when BOOTSTRAP_REQUIRE_REDIS is true",
      },
    });
  });

  test("Redis初期化失敗時はCONFIG_INVALIDを返す", async () => {
    const runtime = await createBootstrapRuntime(
      {
        ...baseConfig,
        redisUrl: "redis://invalid",
      },
      createDependencies({
        createRedisClient: (() => {
          throw new Error("invalid redis url");
        }) as BootstrapRuntimeDependencies["createRedisClient"],
      }),
    );

    expect(runtime.redis).toBeNull();
    expect(runtime.redisSubscriber).toBeNull();
    expect(runtime.bootstrapConfigError).toEqual({
      success: false,
      error: {
        code: "CONFIG_INVALID",
        message: "REDIS_URL is invalid",
      },
    });
  });
});
