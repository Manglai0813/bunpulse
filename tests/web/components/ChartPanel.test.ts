import { describe, expect, test } from "bun:test";
import {
  buildChartEmptyState,
  buildChartPanelHeader,
} from "../../../apps/web/src/components/market/chartPanelViewModel";
import { enMessages, jaMessages } from "../../../apps/web/src/i18n";

describe("ChartPanel", () => {
  test("アクティブ銘柄と点数を表示する", () => {
    const result = buildChartPanelHeader(
      "BTCUSDT",
      [
        { time: 1713433821, value: 65123.45 },
        { time: 1713433881, value: 65130.25 },
      ],
      true,
      jaMessages,
    );

    expect(result).toEqual({
      title: "BTCUSDT",
      subtitle: "2 points 1秒インターバル",
    });
  });

  test("データがない場合は待機表示を出す", () => {
    const result = buildChartPanelHeader("ETHUSDT", [], true, jaMessages);

    expect(result).toEqual({
      title: "ETHUSDT",
      subtitle: "データ待機中",
    });
  });

  test("未購読中は停止表示を出す", () => {
    const result = buildChartPanelHeader(
      "ETHUSDT",
      [{ time: 1713433821, value: 3510.25 }],
      false,
      jaMessages,
    );

    expect(result).toEqual({
      title: "ETHUSDT",
      subtitle: "購読停止中",
    });
  });

  test("未接続時は再接続待機表示を出す", () => {
    const result = buildChartEmptyState("BTCUSDT", [], true, "reconnecting", jaMessages);

    expect(result).toEqual({
      title: "RECONNECTING STREAM...",
      description: "最後のデータを保持したままWebSocket再接続を待機しています",
    });
  });

  test("購読停止中は停止状態を出す", () => {
    const result = buildChartEmptyState(
      "BTCUSDT",
      [{ time: 1713433821, value: 65123.45 }],
      false,
      "open",
      jaMessages,
    );

    expect(result).toEqual({
      title: "購読停止中",
      description: "再購読するとチャート更新を再開します",
    });
  });

  test("en状態は英語表示を出す", () => {
    const result = buildChartPanelHeader("BTCUSDT", [], true, enMessages);

    expect(result.subtitle).toBe("Waiting for data");
  });
});
