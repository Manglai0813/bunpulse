import type { MarketSymbol } from "./types";

export const TICKER_SNAPSHOT_TTL_SECONDS = 60;

export const SYSTEM_CHANNEL = "bunpulse:channel:system" as const;

export const SOURCE_STATUS_KEY = "bunpulse:source:binance:status" as const;

export const TICKER_SOURCE_LOCK_KEY = "bunpulse:ticker:source:lock" as const;

export type TickerSnapshotKey = `bunpulse:ticker:${MarketSymbol}`;

export type TickerChannel = `bunpulse:channel:ticker:${MarketSymbol}`;

export const toTickerSnapshotKey = (symbol: MarketSymbol): TickerSnapshotKey =>
  `bunpulse:ticker:${symbol}`;

export const toTickerChannel = (symbol: MarketSymbol): TickerChannel =>
  `bunpulse:channel:ticker:${symbol}`;
