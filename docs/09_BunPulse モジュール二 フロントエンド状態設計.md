# BunPulse設計文書モジュール二

## 1 概要

この文書はwebアプリのコンポーネント構成と状態設計を定義する。
目的は高頻度更新でReact全体を再描画しないことである。

## 2 状態分離

TanStack Queryは初期データを管理する。
ZustandはWebSocketから届く高頻度状態を管理する。

分類。

1. bootstrap APIの結果はTanStack Queryで扱う。
2. tickersはZustandで扱う。
3. wsStatusはZustandで扱う。
4. subscribedSymbolsはZustandで扱う。
5. chart seriesは上限付きbufferで扱う。

## 3 Zustand Store

```ts
import { create } from "zustand";
import type { MarketSymbol, TickerSnapshot } from "@bunpulse/shared";

export type WsStatus =
  | "connecting"
  | "open"
  | "reconnecting"
  | "closed"
  | "error";

type MarketState = {
  tickers: Record<string, TickerSnapshot>;
  activeSymbol: MarketSymbol | null;
  subscribedSymbols: MarketSymbol[];
  wsStatus: WsStatus;
  updateTicker: (ticker: TickerSnapshot) => void;
  setActiveSymbol: (symbol: MarketSymbol | null) => void;
  addSubscribedSymbol: (symbol: MarketSymbol) => void;
  removeSubscribedSymbol: (symbol: MarketSymbol) => void;
  setWsStatus: (status: WsStatus) => void;
};

export const useMarketStore = create<MarketState>((set) => ({
  tickers: {},
  activeSymbol: null,
  subscribedSymbols: [],
  wsStatus: "closed",

  // 最新価格を保存する
  updateTicker: (ticker) =>
    set((state) => ({
      tickers: {
        ...state.tickers,
        [ticker.symbol]: ticker,
      },
    })),

  // 選択銘柄を保存する
  setActiveSymbol: (symbol) => set({ activeSymbol: symbol }),

  // 購読予定銘柄を追加する
  addSubscribedSymbol: (symbol) =>
    set((state) => {
      if (state.subscribedSymbols.includes(symbol)) return state;
      return { subscribedSymbols: [...state.subscribedSymbols, symbol] };
    }),

  // 購読予定銘柄を削除する
  removeSubscribedSymbol: (symbol) =>
    set((state) => ({
      subscribedSymbols: state.subscribedSymbols.filter((item) => item !== symbol),
    })),

  // 接続状態を保存する
  setWsStatus: (status) => set({ wsStatus: status }),
}));
```

## 4 コンポーネント構成

```text
App
  MarketPage
    ConnectionBadge
    SymbolSidebar
      SymbolList
    PriceGrid
      PriceCard
    ChartPanel
```

責務。

1. MarketPageはbootstrap取得とWebSocket hook起動を行う。
2. ConnectionBadgeはwsStatusを表示する。
3. SymbolSidebarは利用可能なsymbol一覧を表示する。
4. PriceGridはsymbol配列だけを子へ渡す。
5. PriceCardは対象symbolのtickerだけを購読する。
6. ChartPanelはactiveSymbolの系列だけを描画する。

## 5 PriceCard

```tsx
import { useMarketStore } from "../store/useMarketStore";

type PriceCardProps = {
  symbol: string;
};

/**
 * 単一銘柄の価格を表示する
 * 対象銘柄だけを購読する
 */
export const PriceCard = ({ symbol }: PriceCardProps) => {
  const ticker = useMarketStore((state) => state.tickers[symbol]);

  if (!ticker) {
    return (
      <div className="rounded p-4">
        <span>{symbol}</span>
        <span>...</span>
      </div>
    );
  }

  const changeValue = Number(ticker.changePercent);
  const isPositive = changeValue >= 0;
  const displayChange = `${isPositive ? "+" : ""}${ticker.changePercent}%`;

  return (
    <div className="rounded p-4">
      <span>{ticker.symbol}</span>
      <span>{ticker.price}</span>
      <span className={isPositive ? "text-green-500" : "text-red-500"}>
        {displayChange}
      </span>
    </div>
  );
};
```

## 6 WebSocket Hook

useMarketSocketはWebSocket接続と再接続を担当する。

責務。

1. wsStatusを更新する。
2. oncloseで指数退避再接続を予約する。
3. onerrorでは重複再接続を開始しない。
4. 接続成功後にsubscribedSymbolsをsubscribeする。
5. ServerEventをZodで検証する。
6. ticker_updateだけをupdateTickerへ渡す。
7. subscribedとunsubscribedで復元成功を判断する。
8. pingを30秒ごとに送る。

## 7 チャート

MVPでは折線チャートを実装する。
標準K線はOHLC集計が必要なため後続拡張とする。

規則。

1. ChartPanelはactiveSymbolを購読する。
2. チャート系列はMAX_CHART_POINTSを超えた古い点を削除する。
3. requestAnimationFrameで描画更新をまとめる。
4. tickers全体をChartPanelで購読しない。

## 8 再描画規則

1. PriceCardはstate.tickers[symbol]だけを購読する。
2. ConnectionBadgeはstate.wsStatusだけを購読する。
3. 上位コンポーネントはticker実体をpropsで渡さない。
4. tickers全体を直接購読しない。
5. updateTickerは完全なTickerSnapshotだけを保存する。
