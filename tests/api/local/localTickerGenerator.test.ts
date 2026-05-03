import { describe, expect, test } from "bun:test";
import {
  createInitialLocalTickerState,
  nextLocalTickerState,
  toTickerSnapshot,
} from "../../../apps/api/src/local/localTickerGenerator";

describe("localTickerGenerator", () => {
  test("初期状態を作成する", () => {
    const state = createInitialLocalTickerState("btcusdt", {
      now: () => 1713433821000,
    });

    expect(state).toEqual({
      symbol: "BTCUSDT",
      price: 65000,
      changePercent: 0,
      timestamp: 1713433821000,
    });
  });

  test("不正なsymbolではnullを返す", () => {
    const state = createInitialLocalTickerState("BTC/USDT");

    expect(state).toBeNull();
  });

  test("次の状態を生成する", () => {
    const state = nextLocalTickerState(
      {
        symbol: "BTCUSDT",
        price: 65000,
        changePercent: 0,
        timestamp: 1713433821000,
      },
      {
        now: () => 1713433821500,
        random: () => 1,
      },
    );

    expect(state.symbol).toBe("BTCUSDT");
    expect(state.price).toBeCloseTo(65065);
    expect(state.changePercent).toBeCloseTo(0.1);
    expect(state.timestamp).toBe(1713433821500);
  });

  test("TickerSnapshotへ変換する", () => {
    const snapshot = toTickerSnapshot({
      symbol: "ETHUSDT",
      price: 3123.456,
      changePercent: -0.1234,
      timestamp: 1713433821000,
    });

    expect(snapshot).toEqual({
      symbol: "ETHUSDT",
      price: "3123.46",
      changePercent: "-0.12",
      timestamp: 1713433821000,
    });
  });
});
