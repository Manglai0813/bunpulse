import { type MarketSymbolItem, initialMarketSymbols } from "@bunpulse/database";

export const listLocalMarketSymbols = async (): Promise<MarketSymbolItem[]> =>
  initialMarketSymbols
    .filter((symbol) => symbol.isActive)
    .map((symbol) => ({
      symbol: symbol.symbol,
      displayName: symbol.displayName,
    }));
