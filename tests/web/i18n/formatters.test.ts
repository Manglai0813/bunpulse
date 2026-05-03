import { describe, expect, test } from "bun:test";
import {
  formatChartPointCount,
  formatClientStatus,
  formatPrice,
  formatSubscriptionCount,
  formatSymbolTemplate,
  formatTime,
  jaMessages,
} from "../../../apps/web/src/i18n";

describe("i18n formatters", () => {
  test("価格をlocaleに合わせて整形する", () => {
    expect(formatPrice("65123.45", "ja")).toBe("65,123.45");
    expect(formatPrice("65123.45", "en")).toBe("65,123.45");
  });

  test("時刻をlocaleに合わせて整形する", () => {
    expect(formatTime(1713433821000, "ja")).toContain(":");
  });

  test("技術単位は英語のまま整形する", () => {
    expect(formatSubscriptionCount(2, 5)).toBe("2/5 symbols");
    expect(formatClientStatus(1, 2)).toBe("1 clients 2 active");
    expect(formatChartPointCount(3, jaMessages)).toBe("3 points 1秒インターバル");
  });

  test("symbolテンプレートを置換する", () => {
    expect(formatSymbolTemplate("{symbol}を選択", "BTCUSDT")).toBe("BTCUSDTを選択");
  });
});
