import { describe, expect, test } from "bun:test";
import { startTickerSourceLock } from "../../../apps/api/src/routing/tickerSourceLock";

const noopLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
  child: () => noopLogger,
};

const createRedis = () => {
  const values = new Map<string, string>();

  return {
    values,
    client: {
      set: async (key: string, value: string, ...args: string[]) => {
        if (args.includes("NX") && values.has(key)) return null;
        values.set(key, value);
        return "OK";
      },
      get: async (key: string) => values.get(key) ?? null,
      expire: async () => 1,
      del: async (key: string) => {
        const existed = values.delete(key);
        return existed ? 1 : 0;
      },
    },
  };
};

describe("startTickerSourceLock", () => {
  test("lock取得と停止時の解放を行う", async () => {
    const redis = createRedis();

    const lock = await startTickerSourceLock({
      redis: redis.client as never,
      source: "binance",
      logger: noopLogger,
      onLost: () => {},
      refreshIntervalMs: 60_000,
    });

    expect(lock).not.toBeNull();
    expect(redis.values.get("bunpulse:ticker:source:lock")).toBe("binance");

    await lock?.stop();

    expect(redis.values.has("bunpulse:ticker:source:lock")).toBe(false);
  });

  test("他sourceが保持中ならnullを返す", async () => {
    const redis = createRedis();
    redis.values.set("bunpulse:ticker:source:lock", "local");

    const lock = await startTickerSourceLock({
      redis: redis.client as never,
      source: "binance",
      logger: noopLogger,
      onLost: () => {},
      refreshIntervalMs: 60_000,
    });

    expect(lock).toBeNull();
  });
});
