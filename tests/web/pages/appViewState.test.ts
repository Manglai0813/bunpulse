import { describe, expect, test } from "bun:test";
import { buildAppViewState } from "../../../apps/web/src/pages/appViewState";

describe("buildAppViewState", () => {
  test("初期読込中は骨格だけを表示する", () => {
    expect(
      buildAppViewState({
        isBootstrapLoading: true,
        isBootstrapError: false,
        symbolCount: 0,
        tickerCount: 0,
        sourceStatus: null,
        wsStatus: "closed",
      }),
    ).toEqual({
      showSkeleton: true,
      showBootstrapError: false,
      showNoSymbols: false,
      showDashboard: false,
      showWaitingDefault: false,
      showSourceDownDefault: false,
      showWsReconnectDefault: false,
    });
  });

  test("初期取得失敗時はエラー既定画面を表示する", () => {
    expect(
      buildAppViewState({
        isBootstrapLoading: false,
        isBootstrapError: true,
        symbolCount: 0,
        tickerCount: 0,
        sourceStatus: null,
        wsStatus: "closed",
      }).showBootstrapError,
    ).toBe(true);
  });

  test("銘柄あり価格なしなら待機既定画面とdashboardを表示する", () => {
    const result = buildAppViewState({
      isBootstrapLoading: false,
      isBootstrapError: false,
      symbolCount: 5,
      tickerCount: 0,
      sourceStatus: "up",
      wsStatus: "open",
    });

    expect(result.showDashboard).toBe(true);
    expect(result.showWaitingDefault).toBe(true);
  });

  test("データ源downならdashboardとデータ源既定画面を表示する", () => {
    const result = buildAppViewState({
      isBootstrapLoading: false,
      isBootstrapError: false,
      symbolCount: 5,
      tickerCount: 5,
      sourceStatus: "down",
      wsStatus: "open",
    });

    expect(result.showDashboard).toBe(true);
    expect(result.showSourceDownDefault).toBe(true);
  });

  test("価格ありでWS未接続なら再接続既定画面を表示する", () => {
    const result = buildAppViewState({
      isBootstrapLoading: false,
      isBootstrapError: false,
      symbolCount: 5,
      tickerCount: 5,
      sourceStatus: "up",
      wsStatus: "reconnecting",
    });

    expect(result.showDashboard).toBe(true);
    expect(result.showWsReconnectDefault).toBe(true);
  });
});
