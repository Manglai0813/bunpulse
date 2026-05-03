import { describe, expect, test } from "bun:test";
import {
  SOURCE_STATUS_KEY,
  SYSTEM_CHANNEL,
  TICKER_SNAPSHOT_TTL_SECONDS,
  TICKER_SOURCE_LOCK_KEY,
  toTickerChannel,
  toTickerSnapshotKey,
} from "../../packages/shared/src";

describe("Redis channel helpers", () => {
  test("ticker snapshot keyを生成する", () => {
    expect(toTickerSnapshotKey("BTCUSDT")).toBe("bunpulse:ticker:BTCUSDT");
  });

  test("ticker channelを生成する", () => {
    expect(toTickerChannel("BTCUSDT")).toBe("bunpulse:channel:ticker:BTCUSDT");
  });

  test("system channelを固定値として公開する", () => {
    expect(SYSTEM_CHANNEL).toBe("bunpulse:channel:system");
  });

  test("source status keyを固定値として公開する", () => {
    expect(SOURCE_STATUS_KEY).toBe("bunpulse:source:binance:status");
  });

  test("ticker source lock keyを固定値として公開する", () => {
    expect(TICKER_SOURCE_LOCK_KEY).toBe("bunpulse:ticker:source:lock");
  });

  test("snapshot ttlを60秒にする", () => {
    expect(TICKER_SNAPSHOT_TTL_SECONDS).toBe(60);
  });
});
