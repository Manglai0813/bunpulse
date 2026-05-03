import { describe, expect, test } from "bun:test";
import {
  buildChangeClassName,
  buildPriceCardClassName,
  buildPriceCardViewModel,
} from "../../../apps/web/src/components/market/priceCardViewModel";
import { jaMessages } from "../../../apps/web/src/i18n";

describe("PriceCard", () => {
  test("購読中の価格カードを表示する", () => {
    const result = buildPriceCardViewModel(
      "BTCUSDT",
      {
        symbol: "BTCUSDT",
        price: "65123.45",
        changePercent: "2.34",
        timestamp: 1713433821000,
      },
      true,
      true,
      "ja",
      jaMessages,
    );

    expect(result).toMatchObject({
      displaySymbol: "BTCUSDT",
      priceText: "65,123.45",
      changeText: "+2.34%",
      statusText: "LIVE",
      selectionText: "SELECTED",
      isPositive: true,
      isActive: true,
      isSubscribed: true,
    });
    expect(result.updatedText).toContain("更新");
  });

  test("ティッカーがない場合は未購読表示を出す", () => {
    const result = buildPriceCardViewModel("ETHUSDT", null, false, false, "ja", jaMessages);

    expect(result).toEqual({
      displaySymbol: "ETHUSDT",
      priceText: "...",
      changeText: null,
      statusText: "OFF",
      selectionText: "{symbol}を選択",
      updatedText: "更新待機",
      isPositive: true,
      isActive: false,
      isSubscribed: false,
    });
  });

  test("activeカードは白背景を同時に持たない", () => {
    const className = buildPriceCardClassName(true, true);

    expect(className).toContain("bg-[#FFD23F]");
    expect(className).not.toContain("bg-white");
  });

  test("未選択かつ購読中カードは白背景を持つ", () => {
    const className = buildPriceCardClassName(false, true);

    expect(className).toContain("bg-white");
    expect(className).not.toContain("bg-[#FFD23F]");
  });

  test("0%変化は中立色にする", () => {
    const result = buildPriceCardViewModel(
      "BTCUSDT",
      {
        symbol: "BTCUSDT",
        price: "65123.45",
        changePercent: "0.00",
        timestamp: 1713433821000,
      },
      false,
      true,
      "ja",
      jaMessages,
    );

    expect(result.changeText).toBe("0.00%");
    expect(result.isPositive).toBe(false);
    expect(buildChangeClassName(result.isPositive, result.changeText)).toBe("text-[#6B665C]");
  });

  test("負の変化率は下落色にする", () => {
    const result = buildPriceCardViewModel(
      "BTCUSDT",
      {
        symbol: "BTCUSDT",
        price: "65123.45",
        changePercent: "-2.34",
        timestamp: 1713433821000,
      },
      false,
      true,
      "ja",
      jaMessages,
    );

    expect(result.changeText).toBe("-2.34%");
    expect(buildChangeClassName(result.isPositive, result.changeText)).toBe("text-[#FF6B6B]");
  });
});
