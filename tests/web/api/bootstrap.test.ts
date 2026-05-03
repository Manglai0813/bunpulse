import { describe, expect, test } from "bun:test";
import { getWebSocketUrl, parseMarketBootstrapResponse } from "../../../apps/web/src/api/bootstrap";

describe("parseMarketBootstrapResponse", () => {
  test("有効なbootstrap応答を受け入れる", () => {
    const response = parseMarketBootstrapResponse({
      success: true,
      data: {
        symbols: [
          {
            symbol: "BTCUSDT",
            displayName: "Bitcoin",
          },
        ],
        snapshots: [
          {
            symbol: "BTCUSDT",
            price: "65123.45",
            changePercent: "2.34",
            timestamp: 1713433821000,
          },
        ],
      },
    });

    expect(response.data.symbols).toEqual([
      {
        symbol: "BTCUSDT",
        displayName: "Bitcoin",
      },
    ]);
    expect(response.data.snapshots).toHaveLength(1);
  });

  test("不正なbootstrap応答を拒否する", () => {
    expect(() =>
      parseMarketBootstrapResponse({
        success: true,
        data: {
          symbols: [
            {
              symbol: "BTC/USDT",
              displayName: "Bitcoin",
            },
          ],
          snapshots: [],
        },
      }),
    ).toThrow("Invalid market bootstrap response");
  });

  test("api error応答を例外へ変換する", () => {
    expect(() =>
      parseMarketBootstrapResponse({
        success: false,
        error: {
          code: "BOOTSTRAP_LOAD_FAILED",
          message: "Failed to load market bootstrap",
        },
      }),
    ).toThrow("Failed to load market bootstrap");
  });

  test("redis unavailable応答を例外へ変換する", () => {
    expect(() =>
      parseMarketBootstrapResponse({
        success: false,
        error: {
          code: "REDIS_UNAVAILABLE",
          message: "Redis is unavailable for market bootstrap",
        },
      }),
    ).toThrow("Redis is unavailable for market bootstrap");
  });

  test("api base urlからwebsocket urlを生成する", () => {
    expect(getWebSocketUrl("http://localhost:3000")).toBe("ws://localhost:3000/ws");
    expect(getWebSocketUrl("https://api.example.com/base")).toBe("wss://api.example.com/ws");
  });
});
