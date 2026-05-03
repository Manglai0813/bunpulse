import type { MarketSymbolItem } from "@bunpulse/database";
import {
  type BootstrapSuccessResponse,
  type TickerSnapshot,
  buildApiSuccessResponse,
  marketSymbolSchema,
} from "@bunpulse/shared";

export type BootstrapDependencies = {
  listSymbols: () => Promise<MarketSymbolItem[]>;
  getSnapshot: (symbol: string) => Promise<TickerSnapshot | null>;
};

export const buildBootstrapResponse = async ({
  listSymbols,
  getSnapshot,
}: BootstrapDependencies): Promise<BootstrapSuccessResponse> => {
  const symbols = await listSymbols();
  const snapshots: TickerSnapshot[] = [];

  for (const item of symbols) {
    const parsedSymbol = marketSymbolSchema.safeParse(item.symbol);
    if (!parsedSymbol.success) continue;

    const snapshot = await getSnapshot(parsedSymbol.data);
    if (snapshot) {
      snapshots.push(snapshot);
    }
  }

  return buildApiSuccessResponse({
    symbols,
    snapshots,
  });
};
