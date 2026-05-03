import { describe, expect, test } from "bun:test";
import {
  buildSubscriptionCommands,
  diffSubscribedSymbols,
  parseServerEventMessage,
  parseTickerUpdateMessage,
  shouldOpenMarketSocket,
  shouldSyncSubscriptions,
} from "../../../apps/web/src/hooks/useMarketSocket";

describe("diffSubscribedSymbols", () => {
  test("新しい銘柄だけをsubscribe対象にする", () => {
    const result = diffSubscribedSymbols(["BTCUSDT"], ["BTCUSDT", "ETHUSDT"]);

    expect(result).toEqual({
      subscribeSymbols: ["ETHUSDT"],
      unsubscribeSymbols: [],
    });
  });

  test("削除された銘柄だけをunsubscribe対象にする", () => {
    const result = diffSubscribedSymbols(["BTCUSDT", "ETHUSDT"], ["ETHUSDT"]);

    expect(result).toEqual({
      subscribeSymbols: [],
      unsubscribeSymbols: ["BTCUSDT"],
    });
  });

  test("同じ配列なら差分を出さない", () => {
    const result = diffSubscribedSymbols(["BTCUSDT", "ETHUSDT"], ["BTCUSDT", "ETHUSDT"]);

    expect(result).toEqual({
      subscribeSymbols: [],
      unsubscribeSymbols: [],
    });
  });
});

describe("parseTickerUpdateMessage", () => {
  test("ticker_updateだけを取り出す", () => {
    const result = parseTickerUpdateMessage(
      JSON.stringify({
        event: "ticker_update",
        data: {
          symbol: "BTCUSDT",
          price: "65123.45",
          changePercent: "2.34",
          timestamp: 1713433821000,
        },
      }),
    );

    expect(result).toEqual({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "2.34",
      timestamp: 1713433821000,
    });
  });

  test("不正なjsonはnullにする", () => {
    expect(parseTickerUpdateMessage("{")).toBeNull();
  });

  test("ticker_update以外はnullにする", () => {
    const result = parseTickerUpdateMessage(
      JSON.stringify({
        event: "pong",
        timestamp: 1713433821000,
      }),
    );

    expect(result).toBeNull();
  });

  test("schema不正のticker_updateはnullにする", () => {
    const result = parseTickerUpdateMessage(
      JSON.stringify({
        event: "ticker_update",
        data: {
          symbol: "BTCUSDT",
          price: "-1.00",
          changePercent: "2.34",
          timestamp: 1713433821000,
        },
      }),
    );

    expect(result).toBeNull();
  });
});

describe("parseServerEventMessage", () => {
  test("subscribed eventを取り出す", () => {
    const result = parseServerEventMessage(
      JSON.stringify({
        event: "subscribed",
        symbol: "BTCUSDT",
      }),
    );

    expect(result).toEqual({
      event: "subscribed",
      symbol: "BTCUSDT",
    });
  });

  test("error eventを取り出す", () => {
    const result = parseServerEventMessage(
      JSON.stringify({
        event: "error",
        code: "SYMBOL_NOT_ALLOWED",
        message: "Subscribe failed",
      }),
    );

    expect(result).toEqual({
      event: "error",
      code: "SYMBOL_NOT_ALLOWED",
      message: "Subscribe failed",
    });
  });

  test("空messageのerror eventはnullにする", () => {
    const result = parseServerEventMessage(
      JSON.stringify({
        event: "error",
        code: "SYMBOL_NOT_ALLOWED",
        message: "",
      }),
    );

    expect(result).toBeNull();
  });
});

describe("buildSubscriptionCommands", () => {
  test("subscribeとunsubscribeの命令列を生成する", () => {
    const result = buildSubscriptionCommands(["BTCUSDT", "ETHUSDT"], ["ETHUSDT", "SOLUSDT"]);

    expect(result).toEqual([
      {
        action: "subscribe",
        symbol: "SOLUSDT",
      },
      {
        action: "unsubscribe",
        symbol: "BTCUSDT",
      },
    ]);
  });

  test("空配列同士なら命令を生成しない", () => {
    expect(buildSubscriptionCommands([], [])).toEqual([]);
  });
});

describe("shouldSyncSubscriptions", () => {
  test("socketがopenなら同期する", () => {
    expect(shouldSyncSubscriptions(1, 1)).toBe(true);
  });

  test("socketがopen前なら同期しない", () => {
    expect(shouldSyncSubscriptions(0, 1)).toBe(false);
    expect(shouldSyncSubscriptions(null, 1)).toBe(false);
  });
});

describe("shouldOpenMarketSocket", () => {
  test("bootstrap成功かつ銘柄ありなら接続する", () => {
    expect(shouldOpenMarketSocket(true, 1)).toBe(true);
  });

  test("bootstrap未完了または銘柄なしなら接続しない", () => {
    expect(shouldOpenMarketSocket(false, 1)).toBe(false);
    expect(shouldOpenMarketSocket(true, 0)).toBe(false);
  });
});
