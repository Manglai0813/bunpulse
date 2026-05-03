import { describe, expect, test } from "bun:test";
import {
  apiErrorCodeSchema,
  apiErrorResponseSchema,
  bootstrapResponseSchema,
  clientCommandSchema,
  healthResponseSchema,
  marketSymbolSchema,
  serverEventSchema,
  systemStatusResponseSchema,
  tickerSnapshotSchema,
  wsErrorCodeSchema,
} from "../../packages/shared/src";

describe("marketSymbolSchema", () => {
  test("有効な銘柄を受け入れる", () => {
    const result = marketSymbolSchema.safeParse("BTCUSDT");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe("BTCUSDT");
    }
  });

  test("小文字を大文字へ変換する", () => {
    const result = marketSymbolSchema.safeParse("ethusdt");

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toBe("ETHUSDT");
    }
  });

  test("不正な文字を拒否する", () => {
    const result = marketSymbolSchema.safeParse("BTC/USDT");

    expect(result.success).toBe(false);
  });

  test("短すぎる値を拒否する", () => {
    const result = marketSymbolSchema.safeParse("BT");

    expect(result.success).toBe(false);
  });

  test("空白だけの銘柄を拒否する", () => {
    const result = marketSymbolSchema.safeParse("   ");

    expect(result.success).toBe(false);
  });

  test("長すぎる銘柄を拒否する", () => {
    const result = marketSymbolSchema.safeParse("BTCUSDTBTCUSDTBTCUSDT");

    expect(result.success).toBe(false);
  });
});

describe("tickerSnapshotSchema", () => {
  test("有効なスナップショットを受け入れる", () => {
    const result = tickerSnapshotSchema.safeParse({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "2.34",
      timestamp: 1713433821000,
    });

    expect(result.success).toBe(true);
  });

  test("負の変化率を受け入れる", () => {
    const result = tickerSnapshotSchema.safeParse({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "-2.34",
      timestamp: 1713433821000,
    });

    expect(result.success).toBe(true);
  });

  test("プラス記号付きの変化率を拒否する", () => {
    const result = tickerSnapshotSchema.safeParse({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "+2.34",
      timestamp: 1713433821000,
    });

    expect(result.success).toBe(false);
  });

  test("パーセント記号付きの変化率を拒否する", () => {
    const result = tickerSnapshotSchema.safeParse({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "2.34%",
      timestamp: 1713433821000,
    });

    expect(result.success).toBe(false);
  });

  test("負の時刻を拒否する", () => {
    const result = tickerSnapshotSchema.safeParse({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "2.34",
      timestamp: -1,
    });

    expect(result.success).toBe(false);
  });

  test("負の価格を拒否する", () => {
    const result = tickerSnapshotSchema.safeParse({
      symbol: "BTCUSDT",
      price: "-1.00",
      changePercent: "2.34",
      timestamp: 1713433821000,
    });

    expect(result.success).toBe(false);
  });

  test("整数ではない時刻を拒否する", () => {
    const result = tickerSnapshotSchema.safeParse({
      symbol: "BTCUSDT",
      price: "65123.45",
      changePercent: "2.34",
      timestamp: 1713433821000.5,
    });

    expect(result.success).toBe(false);
  });
});

describe("clientCommandSchema", () => {
  test("subscribeを受け入れる", () => {
    const result = clientCommandSchema.safeParse({
      action: "subscribe",
      symbol: "BTCUSDT",
    });

    expect(result.success).toBe(true);
  });

  test("unsubscribeを受け入れる", () => {
    const result = clientCommandSchema.safeParse({
      action: "unsubscribe",
      symbol: "BTCUSDT",
    });

    expect(result.success).toBe(true);
  });

  test("pingを受け入れる", () => {
    const result = clientCommandSchema.safeParse({
      action: "ping",
      timestamp: 1713433821000,
    });

    expect(result.success).toBe(true);
  });

  test("topicを使う命令を拒否する", () => {
    const result = clientCommandSchema.safeParse({
      action: "subscribe",
      topic: "BTCUSDT",
    });

    expect(result.success).toBe(false);
  });

  test("未知のactionを拒否する", () => {
    const result = clientCommandSchema.safeParse({
      action: "open",
      symbol: "BTCUSDT",
    });

    expect(result.success).toBe(false);
  });

  test("pingの不正なtimestampを拒否する", () => {
    const result = clientCommandSchema.safeParse({
      action: "ping",
      timestamp: 0,
    });

    expect(result.success).toBe(false);
  });
});

describe("serverEventSchema", () => {
  test("ticker_updateを受け入れる", () => {
    const result = serverEventSchema.safeParse({
      event: "ticker_update",
      data: {
        symbol: "BTCUSDT",
        price: "65123.45",
        changePercent: "2.34",
        timestamp: 1713433821000,
      },
    });

    expect(result.success).toBe(true);
  });

  test("subscribedを受け入れる", () => {
    const result = serverEventSchema.safeParse({
      event: "subscribed",
      symbol: "BTCUSDT",
    });

    expect(result.success).toBe(true);
  });

  test("errorを受け入れる", () => {
    const result = serverEventSchema.safeParse({
      event: "error",
      code: "SYMBOL_NOT_ALLOWED",
      message: "Symbol is not available",
    });

    expect(result.success).toBe(true);
  });

  test("不完全なeventを拒否する", () => {
    const result = serverEventSchema.safeParse({
      event: "ticker_update",
    });

    expect(result.success).toBe(false);
  });

  test("空messageのerror eventを拒否する", () => {
    const result = serverEventSchema.safeParse({
      event: "error",
      code: "INTERNAL_ERROR",
      message: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("bootstrapResponseSchema", () => {
  test("成功応答を受け入れる", () => {
    const result = bootstrapResponseSchema.safeParse({
      success: true,
      data: {
        symbols: [
          {
            symbol: "BTCUSDT",
            displayName: "Bitcoin",
          },
        ],
        snapshots: [],
      },
    });

    expect(result.success).toBe(true);
  });

  test("エラー応答を受け入れる", () => {
    const result = bootstrapResponseSchema.safeParse({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Failed to load market bootstrap",
      },
    });

    expect(result.success).toBe(true);
  });

  test("成功応答にerrorが混在する形を拒否する", () => {
    const result = bootstrapResponseSchema.safeParse({
      success: true,
      error: {
        code: "INTERNAL_ERROR",
        message: "Unexpected",
      },
    });

    expect(result.success).toBe(false);
  });
});

describe("systemStatusResponseSchema", () => {
  test("成功応答を受け入れる", () => {
    const result = systemStatusResponseSchema.safeParse({
      success: true,
      data: {
        wsClientCount: 1,
        activeSymbolsCount: 2,
        allowedSymbolsCount: 2,
        databaseEnabled: true,
        redisEnabled: true,
        redisSubscriberEnabled: true,
        sourceStatus: {
          event: "source_status",
          source: "binance",
          status: "up",
          timestamp: 1713433821000,
        },
        bootstrapConfigError: null,
        bootstrapRequireRedis: false,
      },
    });

    expect(result.success).toBe(true);
  });

  test("sourceStatus nullを受け入れる", () => {
    const result = systemStatusResponseSchema.safeParse({
      success: true,
      data: {
        wsClientCount: 0,
        activeSymbolsCount: 0,
        allowedSymbolsCount: 2,
        databaseEnabled: true,
        redisEnabled: true,
        redisSubscriberEnabled: true,
        sourceStatus: null,
        bootstrapConfigError: null,
        bootstrapRequireRedis: false,
      },
    });

    expect(result.success).toBe(true);
  });

  test("不正なsource statusを拒否する", () => {
    const result = systemStatusResponseSchema.safeParse({
      success: true,
      data: {
        wsClientCount: 0,
        activeSymbolsCount: 0,
        allowedSymbolsCount: 2,
        databaseEnabled: true,
        redisEnabled: true,
        redisSubscriberEnabled: true,
        sourceStatus: {
          event: "source_status",
          source: "local",
          status: "up",
          timestamp: 1713433821000,
        },
        bootstrapConfigError: null,
        bootstrapRequireRedis: false,
      },
    });

    expect(result.success).toBe(false);
  });

  test("負のカウントを拒否する", () => {
    const result = systemStatusResponseSchema.safeParse({
      success: true,
      data: {
        wsClientCount: -1,
        activeSymbolsCount: 0,
        allowedSymbolsCount: 2,
        databaseEnabled: true,
        redisEnabled: true,
        redisSubscriberEnabled: true,
        sourceStatus: null,
        bootstrapConfigError: null,
        bootstrapRequireRedis: false,
      },
    });

    expect(result.success).toBe(false);
  });
});

describe("apiErrorResponseSchema", () => {
  test("空文字messageを拒否する", () => {
    const result = apiErrorResponseSchema.safeParse({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "",
      },
    });

    expect(result.success).toBe(false);
  });
});

describe("wsErrorCodeSchema", () => {
  test("WebSocket用エラーコードを受け入れる", () => {
    const result = wsErrorCodeSchema.safeParse("INVALID_JSON");

    expect(result.success).toBe(true);
  });
});

describe("apiErrorCodeSchema", () => {
  test("API用エラーコードを受け入れる", () => {
    const result = apiErrorCodeSchema.safeParse("BOOTSTRAP_LOAD_FAILED");

    expect(result.success).toBe(true);
  });

  test("Redis関連エラーコードを受け入れる", () => {
    const result = apiErrorCodeSchema.safeParse("REDIS_UNAVAILABLE");

    expect(result.success).toBe(true);
  });

  test("設定エラーコードを受け入れる", () => {
    const result = apiErrorCodeSchema.safeParse("CONFIG_INVALID");

    expect(result.success).toBe(true);
  });

  test("WebSocket専用コードを拒否する", () => {
    const result = apiErrorCodeSchema.safeParse("INVALID_JSON");

    expect(result.success).toBe(false);
  });
});

describe("healthResponseSchema", () => {
  test("成功応答を受け入れる", () => {
    const result = healthResponseSchema.safeParse({
      success: true,
      data: {
        ok: true,
        service: "bunpulse-api",
      },
    });

    expect(result.success).toBe(true);
  });
});
