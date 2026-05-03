import type { MarketSymbol, MarketSymbolItem } from "@bunpulse/shared";
import { create } from "zustand";

type MarketUiState = {
  activeSymbol: MarketSymbol | null;
  subscribedSymbols: MarketSymbol[];
  reconnectRequestId: number;
  initializeMarketUi: (symbols: MarketSymbolItem[]) => void;
  setActiveSymbol: (symbol: MarketSymbol | null) => void;
  addSubscribedSymbol: (symbol: MarketSymbol) => void;
  removeSubscribedSymbol: (symbol: MarketSymbol) => void;
  requestReconnect: () => void;
};

export const useMarketUiStore = create<MarketUiState>((set) => ({
  activeSymbol: null,
  subscribedSymbols: [],
  reconnectRequestId: 0,

  // 初期銘柄から画面操作状態を準備する
  initializeMarketUi: (symbols) =>
    set((state) => ({
      activeSymbol: state.activeSymbol ?? symbols[0]?.symbol ?? null,
      subscribedSymbols: symbols.map((symbol) => symbol.symbol),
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

  // WebSocket再接続を要求する
  requestReconnect: () =>
    set((state) => ({
      reconnectRequestId: state.reconnectRequestId + 1,
    })),
}));
