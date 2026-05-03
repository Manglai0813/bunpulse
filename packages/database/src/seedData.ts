import type { NewMarketSymbolRow } from "./schema";

export const initialMarketSymbols = [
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
] satisfies NewMarketSymbolRow[];
