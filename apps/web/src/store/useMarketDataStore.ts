import type { MarketSymbol, MarketSymbolItem, TickerSnapshot } from "@bunpulse/shared";
import { create } from "zustand";

export type WsStatus = "connecting" | "open" | "reconnecting" | "closed" | "error";
export type ChartPoint = {
  time: number;
  value: number;
};

const MAX_CHART_POINTS = 300;
const CHART_SAMPLE_INTERVAL_MS = 1_000;

const toChartPoint = (ticker: TickerSnapshot): ChartPoint => ({
  time: Math.floor(ticker.timestamp / 1000),
  value: Number(ticker.price),
});

const shouldAppendChartPoint = (points: ChartPoint[] | undefined, ticker: TickerSnapshot) => {
  const latestPoint = points?.at(-1);
  if (!latestPoint) return true;
  return Math.floor(ticker.timestamp / 1000) - latestPoint.time >= CHART_SAMPLE_INTERVAL_MS / 1000;
};

const appendChartPoint = (points: ChartPoint[] | undefined, ticker: TickerSnapshot) =>
  [...(points ?? []), toChartPoint(ticker)].slice(-MAX_CHART_POINTS);

const shouldAcceptTickerUpdate = (
  symbols: MarketSymbolItem[],
  subscribedSymbols: MarketSymbol[],
  symbol: MarketSymbol,
) => {
  if (symbols.length === 0) return true;
  return subscribedSymbols.includes(symbol);
};

type MarketDataState = {
  symbols: MarketSymbolItem[];
  tickers: Record<string, TickerSnapshot>;
  chartSeries: Record<string, ChartPoint[]>;
  wsStatus: WsStatus;
  setBootstrapData: (symbols: MarketSymbolItem[], snapshots: TickerSnapshot[]) => void;
  updateTicker: (ticker: TickerSnapshot, subscribedSymbols: MarketSymbol[]) => void;
  setWsStatus: (status: WsStatus) => void;
};

export const useMarketDataStore = create<MarketDataState>((set) => ({
  symbols: [],
  tickers: {},
  chartSeries: {},
  wsStatus: "closed",

  // 初期データを保存する
  setBootstrapData: (symbols, snapshots) =>
    set((state) => {
      const tickers = { ...state.tickers };
      const chartSeries = { ...state.chartSeries };

      for (const snapshot of snapshots) {
        tickers[snapshot.symbol] = snapshot;
        chartSeries[snapshot.symbol] = [toChartPoint(snapshot)];
      }

      return {
        symbols,
        tickers,
        chartSeries,
      };
    }),

  // 最新価格を保存する
  updateTicker: (ticker, subscribedSymbols) =>
    set((state) => {
      if (!shouldAcceptTickerUpdate(state.symbols, subscribedSymbols, ticker.symbol)) {
        return state;
      }

      const currentPoints = state.chartSeries[ticker.symbol];
      const nextTickers = {
        ...state.tickers,
        [ticker.symbol]: ticker,
      };

      if (!shouldAppendChartPoint(currentPoints, ticker)) {
        return {
          tickers: nextTickers,
        };
      }

      return {
        tickers: nextTickers,
        chartSeries: {
          ...state.chartSeries,
          [ticker.symbol]: appendChartPoint(currentPoints, ticker),
        },
      };
    }),

  // 接続状態を保存する
  setWsStatus: (status) => set({ wsStatus: status }),
}));
