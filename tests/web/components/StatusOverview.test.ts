import { describe, expect, test } from "bun:test";
import { buildStatusOverviewViewModel } from "../../../apps/web/src/components/market/StatusOverview";
import { enMessages, jaMessages } from "../../../apps/web/src/i18n";

const systemStatusUp = {
  wsClientCount: 1,
  activeSymbolsCount: 2,
  allowedSymbolsCount: 2,
  databaseEnabled: true,
  redisEnabled: true,
  redisSubscriberEnabled: true,
  sourceStatus: {
    event: "source_status" as const,
    source: "binance" as const,
    status: "up" as const,
    timestamp: 1713433821000,
  },
  bootstrapConfigError: null,
  bootstrapRequireRedis: false,
};

describe("StatusOverview", () => {
  test("接続済みかつ購読中なら配信中を表示する", () => {
    expect(
      buildStatusOverviewViewModel(
        "BTCUSDT",
        ["BTCUSDT", "ETHUSDT"],
        2,
        "open",
        systemStatusUp,
        jaMessages,
      ),
    ).toEqual({
      activeSymbolText: "BTCUSDT",
      clientText: "1 clients 2 active",
      infrastructureText: "DB Redis 正常",
      sourceText: "Binance 接続中",
      streamText: "配信中",
      subscriptionText: "2/2 symbols",
    });
  });

  test("接続済みでも未購読なら購読停止中を表示する", () => {
    expect(
      buildStatusOverviewViewModel("BTCUSDT", ["ETHUSDT"], 2, "open", systemStatusUp, jaMessages),
    ).toEqual({
      activeSymbolText: "BTCUSDT",
      clientText: "1 clients 2 active",
      infrastructureText: "DB Redis 正常",
      sourceText: "Binance 接続中",
      subscriptionText: "1/2 symbols",
      streamText: "購読同期中",
    });
  });

  test("接続前は配信待機中を表示する", () => {
    expect(buildStatusOverviewViewModel(null, [], 2, "connecting", null, jaMessages)).toEqual({
      activeSymbolText: "未選択",
      clientText: "0 clients",
      infrastructureText: "確認中",
      sourceText: "データ源確認中",
      subscriptionText: "0/2 symbols",
      streamText: "配信待機中",
    });
  });

  test("データ源が未接続ならデータ源待機中を表示する", () => {
    expect(
      buildStatusOverviewViewModel(
        "BTCUSDT",
        ["BTCUSDT"],
        2,
        "open",
        {
          ...systemStatusUp,
          sourceStatus: {
            event: "source_status",
            source: "binance",
            status: "down",
            timestamp: 1713433821000,
          },
        },
        jaMessages,
      ),
    ).toEqual({
      activeSymbolText: "BTCUSDT",
      clientText: "1 clients 2 active",
      infrastructureText: "DB Redis 正常",
      sourceText: "Binance 待機中",
      streamText: "データ源待機中",
      subscriptionText: "1/2 symbols",
    });
  });

  test("後端の購読数が0なら購読同期中を表示する", () => {
    expect(
      buildStatusOverviewViewModel(
        "BTCUSDT",
        ["BTCUSDT"],
        2,
        "open",
        {
          ...systemStatusUp,
          activeSymbolsCount: 0,
        },
        jaMessages,
      ),
    ).toEqual({
      activeSymbolText: "BTCUSDT",
      clientText: "1 clients 0 active",
      infrastructureText: "DB Redis 正常",
      sourceText: "Binance 接続中",
      streamText: "購読同期中",
      subscriptionText: "1/2 symbols",
    });
  });

  test("Redisが無効なら基盤警告を表示する", () => {
    expect(
      buildStatusOverviewViewModel(
        "BTCUSDT",
        ["BTCUSDT"],
        2,
        "open",
        {
          ...systemStatusUp,
          redisEnabled: false,
        },
        jaMessages,
      ).infrastructureText,
    ).toBe("基盤確認が必要");
  });

  test("sourceStatusがnullならデータ源待機中を表示する", () => {
    expect(
      buildStatusOverviewViewModel(
        "BTCUSDT",
        ["BTCUSDT"],
        2,
        "open",
        {
          ...systemStatusUp,
          sourceStatus: null,
        },
        jaMessages,
      ),
    ).toMatchObject({
      sourceText: "Binance 待機中",
      streamText: "データ源待機中",
    });
  });

  test("en状態は英語表示を出す", () => {
    expect(
      buildStatusOverviewViewModel(null, [], 2, "connecting", null, enMessages).streamText,
    ).toBe("Waiting for stream");
  });
});
