import { describe, expect, test } from "bun:test";
import { listLocalMarketSymbols } from "../../../apps/api/src/local/localSymbols";

describe("listLocalMarketSymbols", () => {
  test("ローカル銘柄一覧を返す", async () => {
    const symbols = await listLocalMarketSymbols();

    expect(symbols).toEqual([
      {
        symbol: "BTCUSDT",
        displayName: "Bitcoin",
      },
      {
        symbol: "ETHUSDT",
        displayName: "Ethereum",
      },
      {
        symbol: "BNBUSDT",
        displayName: "BNB",
      },
      {
        symbol: "SOLUSDT",
        displayName: "Solana",
      },
      {
        symbol: "XRPUSDT",
        displayName: "XRP",
      },
    ]);
  });
});
