import { describe, expect, test } from "bun:test";
import { parseBinanceTicker } from "../../../apps/api/src/gateway/binanceParser";

describe("parseBinanceTicker", () => {
  test("Binance tickerをTickerSnapshotへ変換する", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        s: "BTCUSDT",
        c: "65123.45",
        P: "2.34",
        E: 1713433821000,
      }),
    );

    expect(result).toEqual({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "2.34",
      timestamp: 1713433821000,
    });
  });

  test("小文字symbolを大文字へ変換する", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        s: "ethusdt",
        c: "3123.45",
        P: "-1.23",
        E: 1713433821000,
      }),
    );

    expect(result?.symbol).toBe("ETHUSDT");
  });

  test("Binance miniTickerから変化率を計算する", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        s: "BTCUSDT",
        c: "110.00",
        o: "100.00",
        E: 1713433821000,
      }),
    );

    expect(result).toEqual({
      symbol: "BTCUSDT",
      price: "110.00",
      changePercent: "10.00",
      timestamp: 1713433821000,
    });
  });

  test("combined stream形式をTickerSnapshotへ変換する", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        stream: "btcusdt@miniTicker",
        data: {
          s: "BTCUSDT",
          c: "95.00",
          o: "100.00",
          E: 1713433821000,
        },
      }),
    );

    expect(result).toEqual({
      symbol: "BTCUSDT",
      price: "95.00",
      changePercent: "-5.00",
      timestamp: 1713433821000,
    });
  });

  test("JSONではない入力をnullにする", () => {
    const result = parseBinanceTicker("not json");

    expect(result).toBeNull();
  });

  test("必須項目が不足する入力をnullにする", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        s: "BTCUSDT",
        c: "65123.45",
        E: 1713433821000,
      }),
    );

    expect(result).toBeNull();
  });

  test("型が不正な入力をnullにする", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        s: "BTCUSDT",
        c: 65123.45,
        P: "2.34",
        E: 1713433821000,
      }),
    );

    expect(result).toBeNull();
  });

  test("始値が0のminiTickerはnullにする", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        s: "BTCUSDT",
        c: "110.00",
        o: "0",
        E: 1713433821000,
      }),
    );

    expect(result).toBeNull();
  });

  test("負の価格はnullにする", () => {
    const result = parseBinanceTicker(
      JSON.stringify({
        s: "BTCUSDT",
        c: "-1.00",
        P: "2.34",
        E: 1713433821000,
      }),
    );

    expect(result).toBeNull();
  });
});
