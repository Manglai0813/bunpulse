import { describe, expect, test } from "bun:test";
import {
  type MarketSymbolRow,
  initialMarketSymbols,
  toMarketSymbolItem,
} from "../../packages/database/src";

const createRow = (overrides: Partial<MarketSymbolRow>): MarketSymbolRow => ({
  id: 1,
  symbol: "BTCUSDT",
  displayName: "Bitcoin",
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  ...overrides,
});

describe("marketSymbolsRepository helpers", () => {
  test("DB行を公開DTOへ変換する", () => {
    const item = toMarketSymbolItem(createRow({ symbol: "ETHUSDT", displayName: "Ethereum" }));

    expect(item).toEqual({
      symbol: "ETHUSDT",
      displayName: "Ethereum",
    });
  });

  test("初期データに主要5銘柄を含める", () => {
    expect(initialMarketSymbols).toEqual([
      {
        symbol: "BTCUSDT",
        displayName: "Bitcoin",
        isActive: true,
      },
      {
        symbol: "ETHUSDT",
        displayName: "Ethereum",
        isActive: true,
      },
      {
        symbol: "BNBUSDT",
        displayName: "BNB",
        isActive: true,
      },
      {
        symbol: "SOLUSDT",
        displayName: "Solana",
        isActive: true,
      },
      {
        symbol: "XRPUSDT",
        displayName: "XRP",
        isActive: true,
      },
    ]);
  });
});
