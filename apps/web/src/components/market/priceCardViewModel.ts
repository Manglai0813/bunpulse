import type { MarketSymbol } from "@bunpulse/shared";
import { type Locale, type Messages, formatPrice, formatTime } from "../../i18n";

export type PriceCardViewModel = {
  displaySymbol: MarketSymbol;
  priceText: string;
  changeText: string | null;
  statusText: string;
  selectionText: string;
  updatedText: string;
  isPositive: boolean;
  isActive: boolean;
  isSubscribed: boolean;
};

const priceCardBaseClassName =
  "relative flex min-h-36 cursor-pointer flex-col justify-between transition-all duration-150 sm:min-h-40";
const priceCardSubscribedClassName = "bg-white opacity-100";
const priceCardUnsubscribedClassName = "bg-[#E4E3E0] opacity-60 shadow-[5px_5px_0_0_#111111]";
const priceCardInactiveClassName = "border-2 border-[#111111] shadow-[5px_5px_0_0_#111111]";
const priceCardActiveClassName =
  "overflow-hidden border-4 border-[#111111] bg-[#FFD23F] shadow-[8px_8px_0_0_#111111]";

export const buildPriceCardClassName = (isActive: boolean, isSubscribed: boolean) => {
  if (isActive) {
    return [priceCardBaseClassName, priceCardActiveClassName].join(" ");
  }

  return [
    priceCardBaseClassName,
    priceCardInactiveClassName,
    isSubscribed ? priceCardSubscribedClassName : priceCardUnsubscribedClassName,
  ].join(" ");
};

export const buildNameClassName = (isActive: boolean) =>
  isActive
    ? "text-xs font-bold text-[#111111]/60 italic"
    : "text-xs font-bold text-[#6B665C] italic";

export const buildChangeClassName = (isPositive: boolean, changeText: string | null) => {
  if (isPositive) return "text-[#88D498]";
  if (changeText?.startsWith("-")) return "text-[#FF6B6B]";
  return "text-[#6B665C]";
};

export const buildPriceFlashClassName = (
  shouldFlash: boolean,
  isPositive: boolean,
  changeText: string | null,
) => {
  if (shouldFlash && isPositive) return "text-[#88D498]";
  if (shouldFlash && changeText?.startsWith("-")) return "text-[#FF6B6B]";
  return "text-[#111111]";
};

/**
 * 価格カードの表示値を組み立てる
 */
export const buildPriceCardViewModel = (
  symbol: MarketSymbol,
  ticker: {
    symbol: MarketSymbol;
    price: string;
    changePercent: string;
    timestamp: number;
  } | null,
  isActive: boolean,
  isSubscribed: boolean,
  locale: Locale,
  messages: Messages,
): PriceCardViewModel => {
  const statusText = isSubscribed ? messages.priceCard.live : messages.priceCard.off;
  const selectionText = isActive ? messages.priceCard.selected : messages.priceCard.selectSymbol;

  if (!ticker) {
    return {
      displaySymbol: symbol,
      priceText: "...",
      changeText: null,
      statusText,
      selectionText,
      updatedText: messages.priceCard.noUpdate,
      isPositive: true,
      isActive,
      isSubscribed,
    };
  }

  const changeValue = Number(ticker.changePercent);
  const isPositive = changeValue > 0;

  return {
    displaySymbol: ticker.symbol,
    priceText: formatPrice(ticker.price, locale),
    changeText: `${isPositive ? "+" : ""}${ticker.changePercent}%`,
    statusText,
    selectionText,
    updatedText: `${messages.priceCard.lastUpdatedPrefix} ${formatTime(ticker.timestamp, locale)}`,
    isPositive,
    isActive,
    isSubscribed,
  };
};
