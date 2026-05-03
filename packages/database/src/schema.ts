import { boolean, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";

export const marketSymbols = pgTable("market_symbols", {
  id: serial("id").primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull().unique(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type MarketSymbolRow = typeof marketSymbols.$inferSelect;

export type NewMarketSymbolRow = typeof marketSymbols.$inferInsert;
