import { describe, expect, test } from "bun:test";
import { buildSystemFlowNodes } from "../../../apps/web/src/components/market/SystemFlowStrip";
import { enMessages, jaMessages } from "../../../apps/web/src/i18n";

const systemStatusUp = {
  wsClientCount: 1,
  activeSymbolsCount: 5,
  allowedSymbolsCount: 5,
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

describe("SystemFlowStrip", () => {
  test("全依存が正常ならlive状態を表示する", () => {
    expect(buildSystemFlowNodes(systemStatusUp, "open", jaMessages)).toEqual([
      {
        label: "BINANCE",
        state: "up",
        statusText: "UP",
      },
      {
        label: "REDIS",
        state: "up",
        statusText: "正常",
      },
      {
        label: "API GATEWAY",
        state: "up",
        statusText: "稼働中",
      },
      {
        label: "WS",
        state: "live",
        statusText: "5 ACTIVE",
      },
      {
        label: "FRONTEND",
        state: "live",
        statusText: "LIVE",
      },
    ]);
  });

  test("状態未取得なら待機表示にする", () => {
    expect(
      buildSystemFlowNodes(null, "connecting", jaMessages).map((node) => node.statusText),
    ).toEqual(["WAIT", "確認中", "確認中", "待機中", "SYNC"]);
  });

  test("Redis無効ならwarning状態にする", () => {
    const nodes = buildSystemFlowNodes(
      {
        ...systemStatusUp,
        redisEnabled: false,
      },
      "open",
      jaMessages,
    );

    expect(nodes[1]).toEqual({
      label: "REDIS",
      state: "warning",
      statusText: "確認中",
    });
  });

  test("activeSymbolsCountが0ならfrontendはsync状態にする", () => {
    const nodes = buildSystemFlowNodes(
      {
        ...systemStatusUp,
        activeSymbolsCount: 0,
      },
      "open",
      jaMessages,
    );

    expect(nodes[3]).toEqual({
      label: "WS",
      state: "wait",
      statusText: "待機中",
    });
    expect(nodes[4]).toEqual({
      label: "FRONTEND",
      state: "wait",
      statusText: "SYNC",
    });
  });

  test("en状態は英語表示を出す", () => {
    expect(buildSystemFlowNodes(null, "connecting", enMessages)[1]?.statusText).toBe("Checking");
  });
});
