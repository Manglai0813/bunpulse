import { describe, expect, test } from "bun:test";
import { useMarketUiStore } from "../../../apps/web/src/store/useMarketUiStore";

const resetUiStore = () => {
  useMarketUiStore.setState({
    activeSymbol: null,
    subscribedSymbols: [],
    reconnectRequestId: 0,
  });
};

describe("useMarketUiStore", () => {
  test("bootstrap symbolsから画面操作状態を初期化する", () => {
    resetUiStore();

    useMarketUiStore.getState().initializeMarketUi([
      { symbol: "BTCUSDT", displayName: "Bitcoin" },
      { symbol: "ETHUSDT", displayName: "Ethereum" },
    ]);

    const state = useMarketUiStore.getState();

    expect(state.activeSymbol).toBe("BTCUSDT");
    expect(state.subscribedSymbols).toEqual(["BTCUSDT", "ETHUSDT"]);
  });

  test("既存activeSymbolがある場合は初期化で上書きしない", () => {
    resetUiStore();
    useMarketUiStore.getState().setActiveSymbol("ETHUSDT");

    useMarketUiStore.getState().initializeMarketUi([{ symbol: "BTCUSDT", displayName: "Bitcoin" }]);

    expect(useMarketUiStore.getState().activeSymbol).toBe("ETHUSDT");
  });

  test("購読予定銘柄を重複なく追加する", () => {
    resetUiStore();

    useMarketUiStore.getState().addSubscribedSymbol("BTCUSDT");
    useMarketUiStore.getState().addSubscribedSymbol("BTCUSDT");

    expect(useMarketUiStore.getState().subscribedSymbols).toEqual(["BTCUSDT"]);
  });

  test("購読予定銘柄を削除する", () => {
    resetUiStore();

    useMarketUiStore.setState({
      subscribedSymbols: ["BTCUSDT", "ETHUSDT"],
    });
    useMarketUiStore.getState().removeSubscribedSymbol("BTCUSDT");

    expect(useMarketUiStore.getState().subscribedSymbols).toEqual(["ETHUSDT"]);
  });

  test("存在しない購読予定銘柄の削除では配列を変えない", () => {
    resetUiStore();

    useMarketUiStore.setState({
      subscribedSymbols: ["BTCUSDT"],
    });
    useMarketUiStore.getState().removeSubscribedSymbol("ETHUSDT");

    expect(useMarketUiStore.getState().subscribedSymbols).toEqual(["BTCUSDT"]);
  });

  test("WebSocket再接続要求を増やす", () => {
    resetUiStore();

    useMarketUiStore.getState().requestReconnect();

    expect(useMarketUiStore.getState().reconnectRequestId).toBe(1);
  });
});
