import { describe, expect, test } from "bun:test";
import type { TickerSnapshot } from "@bunpulse/shared";
import { TickerThrottler } from "../../../apps/api/src/routing/tickerThrottler";

const createSnapshot = (symbol: TickerSnapshot["symbol"], price: string): TickerSnapshot => ({
  symbol,
  price,
  changePercent: "1.23",
  timestamp: 1713433821000,
});

describe("TickerThrottler", () => {
  test("同一symbolでは最後の値だけをflushする", async () => {
    const flushedSnapshots: TickerSnapshot[] = [];
    const throttler = new TickerThrottler(200, (snapshot) => {
      flushedSnapshots.push(snapshot);
    });

    throttler.update(createSnapshot("BTCUSDT", "65000"));
    throttler.update(createSnapshot("BTCUSDT", "65100"));

    await throttler.flush();

    expect(flushedSnapshots).toHaveLength(1);
    expect(flushedSnapshots[0]?.price).toBe("65100");
  });

  test("複数symbolをflushする", async () => {
    const flushedSnapshots: TickerSnapshot[] = [];
    const throttler = new TickerThrottler(200, (snapshot) => {
      flushedSnapshots.push(snapshot);
    });

    throttler.update(createSnapshot("BTCUSDT", "65000"));
    throttler.update(createSnapshot("ETHUSDT", "3100"));

    await throttler.flush();

    expect(flushedSnapshots.map((snapshot) => snapshot.symbol).sort()).toEqual([
      "BTCUSDT",
      "ETHUSDT",
    ]);
  });

  test("flush後に保持値を消す", async () => {
    const flushedSnapshots: TickerSnapshot[] = [];
    const throttler = new TickerThrottler(200, (snapshot) => {
      flushedSnapshots.push(snapshot);
    });

    throttler.update(createSnapshot("BTCUSDT", "65000"));

    await throttler.flush();
    await throttler.flush();

    expect(flushedSnapshots).toHaveLength(1);
  });
});
