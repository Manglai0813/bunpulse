import { eq } from "drizzle-orm";
import type { DatabaseClient } from "./client";
import { type MarketSymbolRow, marketSymbols } from "./schema";
import { initialMarketSymbols } from "./seedData";

export type MarketSymbolItem = {
  symbol: string;
  displayName: string;
};

export const toMarketSymbolItem = (row: Pick<MarketSymbolRow, "symbol" | "displayName">) => ({
  symbol: row.symbol,
  displayName: row.displayName,
});

export const listActiveMarketSymbols = async (db: DatabaseClient) => {
  const rows = await db
    .select({
      symbol: marketSymbols.symbol,
      displayName: marketSymbols.displayName,
    })
    .from(marketSymbols)
    .where(eq(marketSymbols.isActive, true));

  return rows.map(toMarketSymbolItem);
};

export const seedMarketSymbols = async (db: DatabaseClient) => {
  await db.insert(marketSymbols).values(initialMarketSymbols).onConflictDoNothing({
    target: marketSymbols.symbol,
  });
};
