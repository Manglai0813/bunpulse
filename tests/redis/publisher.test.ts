import { describe, expect, test } from "bun:test";
import {
  acquireTickerSourceLock,
  getSourceStatus,
  publishSourceStatus,
  publishTickerForSymbol,
  refreshTickerSourceLock,
  releaseTickerSourceLock,
} from "../../packages/redis/src/publisher";
import { getTickerSnapshot } from "../../packages/redis/src/snapshot";

const createRedis = () => {
  const values = new Map<string, string>();
  const published: Array<{ channel: string; payload: string }> = [];

  return {
    values,
    published,
    client: {
      set: async (key: string, value: string, ...args: string[]) => {
        if (args.includes("NX") && values.has(key)) return null;
        values.set(key, value);
        return "OK";
      },
      get: async (key: string) => values.get(key) ?? null,
      del: async (key: string) => {
        const existed = values.delete(key);
        return existed ? 1 : 0;
      },
      expire: async () => 1,
      publish: async (channel: string, payload: string) => {
        published.push({ channel, payload });
        return 1;
      },
    },
  };
};

describe("source status helpers", () => {
  test("source statusを保存してpublishする", async () => {
    const redis = createRedis();

    await publishSourceStatus(redis.client as never, "up", 1713433821000);

    expect(await getSourceStatus(redis.client as never)).toEqual({
      event: "source_status",
      source: "binance",
      status: "up",
      timestamp: 1713433821000,
    });
    expect(redis.published).toHaveLength(1);
  });

  test("不正なsource statusはnullにする", async () => {
    const redis = createRedis();
    redis.values.set("bunpulse:source:binance:status", JSON.stringify({ event: "unknown" }));

    expect(await getSourceStatus(redis.client as never)).toBeNull();
  });

  test("JSONとして壊れたsource statusはnullにする", async () => {
    const redis = createRedis();
    redis.values.set("bunpulse:source:binance:status", "{");

    expect(await getSourceStatus(redis.client as never)).toBeNull();
  });
});

describe("ticker snapshot helpers", () => {
  test("壊れたJSONのsnapshotはnullにする", async () => {
    const redis = createRedis();
    redis.values.set("bunpulse:ticker:BTCUSDT", "{");

    expect(await getTickerSnapshot(redis.client as never, "BTCUSDT")).toBeNull();
  });

  test("schema不正のsnapshotはnullにする", async () => {
    const redis = createRedis();
    redis.values.set(
      "bunpulse:ticker:BTCUSDT",
      JSON.stringify({
        symbol: "BTCUSDT",
        price: "-1.00",
        changePercent: "2.34",
        timestamp: 1713433821000,
      }),
    );

    expect(await getTickerSnapshot(redis.client as never, "BTCUSDT")).toBeNull();
  });

  test("symbol不一致のpublishを拒否する", async () => {
    const redis = createRedis();

    await expect(
      publishTickerForSymbol(redis.client as never, "BTCUSDT", {
        symbol: "ETHUSDT",
        price: "3123.45",
        changePercent: "1.20",
        timestamp: 1713433821000,
      }),
    ).rejects.toThrow("symbol mismatch");
  });
});

describe("ticker source lock helpers", () => {
  test("同時source起動を拒否する", async () => {
    const redis = createRedis();

    expect(await acquireTickerSourceLock(redis.client as never, "local")).toBe(true);
    expect(await acquireTickerSourceLock(redis.client as never, "binance")).toBe(false);
  });

  test("同じsourceだけlockを更新できる", async () => {
    const redis = createRedis();

    await acquireTickerSourceLock(redis.client as never, "binance");

    expect(await refreshTickerSourceLock(redis.client as never, "binance")).toBe(true);
    expect(await refreshTickerSourceLock(redis.client as never, "local")).toBe(false);
  });

  test("同じsourceだけlockを解放できる", async () => {
    const redis = createRedis();

    await acquireTickerSourceLock(redis.client as never, "binance");

    expect(await releaseTickerSourceLock(redis.client as never, "local")).toBe(false);
    expect(await releaseTickerSourceLock(redis.client as never, "binance")).toBe(true);
    expect(await acquireTickerSourceLock(redis.client as never, "local")).toBe(true);
  });
});
