import { describe, expect, test } from "bun:test";
import { buildBootstrapResponse } from "../../../apps/api/src/http/bootstrapService";

describe("buildBootstrapResponse", () => {
  test("symbolsとsnapshotsを返す", async () => {
    const response = await buildBootstrapResponse({
      listSymbols: async () => [
        {
          symbol: "BTCUSDT",
          displayName: "Bitcoin",
        },
        {
          symbol: "ETHUSDT",
          displayName: "Ethereum",
        },
      ],
      getSnapshot: async (symbol) => {
        if (symbol !== "BTCUSDT") return null;

        return {
          symbol: "BTCUSDT",
          price: "65123.45",
          changePercent: "2.34",
          timestamp: 1713433821000,
        };
      },
    });

    expect(response).toEqual({
      success: true,
      data: {
        symbols: [
          {
            symbol: "BTCUSDT",
            displayName: "Bitcoin",
          },
          {
            symbol: "ETHUSDT",
            displayName: "Ethereum",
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
  });

  test("不正なsymbolはsnapshot取得を行わない", async () => {
    const requestedSymbols: string[] = [];

    const response = await buildBootstrapResponse({
      listSymbols: async () => [
        {
          symbol: "BTC/USDT",
          displayName: "Broken",
        },
      ],
      getSnapshot: async (symbol) => {
        requestedSymbols.push(symbol);
        return null;
      },
    });

    expect(requestedSymbols).toEqual([]);
    expect(response).toEqual({
      success: true,
      data: {
        symbols: [
          {
            symbol: "BTC/USDT",
            displayName: "Broken",
          },
        ],
        snapshots: [],
      },
    });
  });

  test("一部snapshotが欠けてもsymbolsは維持する", async () => {
    const response = await buildBootstrapResponse({
      listSymbols: async () => [
        {
          symbol: "BTCUSDT",
          displayName: "Bitcoin",
        },
        {
          symbol: "ETHUSDT",
          displayName: "Ethereum",
        },
      ],
      getSnapshot: async () => null,
    });

    expect(response).toEqual({
      success: true,
      data: {
        symbols: [
          {
            symbol: "BTCUSDT",
            displayName: "Bitcoin",
          },
          {
            symbol: "ETHUSDT",
            displayName: "Ethereum",
          },
        ],
        snapshots: [],
      },
    });
  });
});
