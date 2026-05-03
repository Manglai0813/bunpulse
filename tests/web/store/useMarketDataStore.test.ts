import { describe, expect, test } from "bun:test";
import { useMarketDataStore } from "../../../apps/web/src/store/useMarketDataStore";

const resetDataStore = () => {
  useMarketDataStore.setState({
    symbols: [],
    tickers: {},
    chartSeries: {},
    wsStatus: "closed",
  });
};

describe("useMarketDataStore", () => {
  test("bootstrap dataを保存する", () => {
    resetDataStore();

    useMarketDataStore.getState().setBootstrapData(
      [
        { symbol: "BTCUSDT", displayName: "Bitcoin" },
        { symbol: "ETHUSDT", displayName: "Ethereum" },
      ],
      [
        {
          symbol: "BTCUSDT",
          price: "65123.45",
          changePercent: "2.34",
          timestamp: 1713433821000,
        },
      ],
    );

    const state = useMarketDataStore.getState();

    expect(state.symbols).toHaveLength(2);
    expect(state.tickers.BTCUSDT?.price).toBe("65123.45");
    expect(state.chartSeries.BTCUSDT).toEqual([{ time: 1713433821, value: 65123.45 }]);
  });

  test("最新価格更新でchart seriesへ点を追加する", () => {
    resetDataStore();
    useMarketDataStore.setState({
      symbols: [{ symbol: "BTCUSDT", displayName: "Bitcoin" }],
    });

    useMarketDataStore.getState().updateTicker(
      {
        symbol: "BTCUSDT",
        price: "65123.45",
        changePercent: "2.34",
        timestamp: 1713433821000,
      },
      ["BTCUSDT"],
    );

    expect(useMarketDataStore.getState().chartSeries.BTCUSDT).toEqual([
      {
        time: 1713433821,
        value: 65123.45,
      },
    ]);
  });

  test("1秒未満の高頻度更新ではchart seriesへ点を追加しない", () => {
    const store = useMarketDataStore.getState();
    store.setBootstrapData(
      [
        {
          symbol: "BTCUSDT",
          displayName: "Bitcoin",
        },
      ],
      [
        {
          symbol: "BTCUSDT",
          price: "65100.00",
          changePercent: "1.00",
          timestamp: 1713433821000,
        },
      ],
    );

    store.updateTicker(
      {
        symbol: "BTCUSDT",
        price: "65110.00",
        changePercent: "1.10",
        timestamp: 1713433821500,
      },
      ["BTCUSDT"],
    );

    expect(useMarketDataStore.getState().tickers.BTCUSDT.price).toBe("65110.00");
    expect(useMarketDataStore.getState().chartSeries.BTCUSDT).toEqual([
      {
        time: 1713433821,
        value: 65100,
      },
    ]);
  });

  test("chart pointが増えない更新ではchartSeries参照を維持する", () => {
    resetDataStore();
    const store = useMarketDataStore.getState();
    store.setBootstrapData(
      [
        {
          symbol: "BTCUSDT",
          displayName: "Bitcoin",
        },
      ],
      [
        {
          symbol: "BTCUSDT",
          price: "65100.00",
          changePercent: "1.00",
          timestamp: 1713433821000,
        },
      ],
    );

    const previousChartSeries = useMarketDataStore.getState().chartSeries;

    store.updateTicker(
      {
        symbol: "BTCUSDT",
        price: "65110.00",
        changePercent: "1.10",
        timestamp: 1713433821500,
      },
      ["BTCUSDT"],
    );

    expect(useMarketDataStore.getState().chartSeries).toBe(previousChartSeries);
  });

  test("chart pointが増えない更新では対象tickerだけを更新する", () => {
    resetDataStore();
    const store = useMarketDataStore.getState();
    store.setBootstrapData(
      [
        {
          symbol: "BTCUSDT",
          displayName: "Bitcoin",
        },
        {
          symbol: "ETHUSDT",
          displayName: "Ethereum",
        },
      ],
      [
        {
          symbol: "BTCUSDT",
          price: "65100.00",
          changePercent: "1.00",
          timestamp: 1713433821000,
        },
        {
          symbol: "ETHUSDT",
          price: "3200.00",
          changePercent: "0.50",
          timestamp: 1713433821000,
        },
      ],
    );

    store.updateTicker(
      {
        symbol: "BTCUSDT",
        price: "65110.00",
        changePercent: "1.10",
        timestamp: 1713433821500,
      },
      ["BTCUSDT", "ETHUSDT"],
    );

    expect(useMarketDataStore.getState().tickers.BTCUSDT?.price).toBe("65110.00");
    expect(useMarketDataStore.getState().tickers.ETHUSDT?.price).toBe("3200.00");
  });

  test("1秒以上離れた更新ではchart seriesへ点を追加する", () => {
    const store = useMarketDataStore.getState();
    store.setBootstrapData(
      [
        {
          symbol: "BTCUSDT",
          displayName: "Bitcoin",
        },
      ],
      [
        {
          symbol: "BTCUSDT",
          price: "65100.00",
          changePercent: "1.00",
          timestamp: 1713433821000,
        },
      ],
    );

    store.updateTicker(
      {
        symbol: "BTCUSDT",
        price: "65120.00",
        changePercent: "1.20",
        timestamp: 1713433822000,
      },
      ["BTCUSDT"],
    );

    expect(useMarketDataStore.getState().tickers.BTCUSDT.price).toBe("65120.00");
    expect(useMarketDataStore.getState().chartSeries.BTCUSDT).toEqual([
      {
        time: 1713433821,
        value: 65100,
      },
      {
        time: 1713433822,
        value: 65120,
      },
    ]);
  });

  test("未購読銘柄の最新価格更新を無視する", () => {
    resetDataStore();
    useMarketDataStore.setState({
      symbols: [{ symbol: "BTCUSDT", displayName: "Bitcoin" }],
      tickers: {
        BTCUSDT: {
          symbol: "BTCUSDT",
          price: "65100.00",
          changePercent: "1.00",
          timestamp: 1713433800000,
        },
      },
      chartSeries: {
        BTCUSDT: [{ time: 1713433800, value: 65100 }],
      },
    });

    useMarketDataStore.getState().updateTicker(
      {
        symbol: "BTCUSDT",
        price: "65123.45",
        changePercent: "2.34",
        timestamp: 1713433821000,
      },
      [],
    );

    expect(useMarketDataStore.getState().tickers.BTCUSDT).toEqual({
      symbol: "BTCUSDT",
      price: "65100.00",
      changePercent: "1.00",
      timestamp: 1713433800000,
    });
    expect(useMarketDataStore.getState().chartSeries.BTCUSDT).toEqual([
      {
        time: 1713433800,
        value: 65100,
      },
    ]);
  });

  test("chart seriesの点数上限を維持する", () => {
    resetDataStore();
    useMarketDataStore.setState({
      symbols: [{ symbol: "BTCUSDT", displayName: "Bitcoin" }],
    });

    for (let index = 0; index < 305; index += 1) {
      useMarketDataStore.getState().updateTicker(
        {
          symbol: "BTCUSDT",
          price: `${65000 + index}`,
          changePercent: "0.10",
          timestamp: 1713433821000 + index * 1000,
        },
        ["BTCUSDT"],
      );
    }

    const points = useMarketDataStore.getState().chartSeries.BTCUSDT ?? [];

    expect(points).toHaveLength(300);
    expect(points[0]).toEqual({
      time: 1713433826,
      value: 65005,
    });
    expect(points.at(-1)).toEqual({
      time: 1713434125,
      value: 65304,
    });
  });

  test("WebSocket状態を保存する", () => {
    resetDataStore();

    useMarketDataStore.getState().setWsStatus("open");

    expect(useMarketDataStore.getState().wsStatus).toBe("open");
  });
});
