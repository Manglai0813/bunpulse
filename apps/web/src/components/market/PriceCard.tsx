import type { MarketSymbol } from "@bunpulse/shared";
import { memo, useEffect, useState } from "react";
import { type Messages, formatSymbolTemplate } from "../../i18n";
import { useI18n } from "../../i18n/useI18n";
import { useMarketDataStore } from "../../store/useMarketDataStore";
import { useMarketUiStore } from "../../store/useMarketUiStore";
import {
  type PriceCardViewModel,
  buildChangeClassName,
  buildNameClassName,
  buildPriceCardClassName,
  buildPriceCardViewModel,
  buildPriceFlashClassName,
} from "./priceCardViewModel";

type PriceCardProps = {
  symbol: MarketSymbol;
  displayName: string;
};

const subscribeButtonClassName =
  "border border-[#111111] p-1 transition-all active:translate-x-px active:translate-y-px";

type PriceCardBodyProps = {
  symbol: MarketSymbol;
  displayName: string;
  tickerExists: boolean;
  viewModel: PriceCardViewModel;
  messages: Messages;
  priceClassName: string;
  changeClassName: string;
  onSelect: () => void;
};

const PriceCardBody = ({
  symbol,
  displayName,
  tickerExists,
  viewModel,
  messages,
  priceClassName,
  changeClassName,
  onSelect,
}: PriceCardBodyProps) => (
  <button
    type="button"
    className="absolute inset-0 z-10 flex cursor-pointer flex-col justify-between bg-transparent p-3 text-left text-[#111111] focus-visible:outline-3 focus-visible:outline-offset-[-6px] focus-visible:outline-dashed focus-visible:outline-[#111111] sm:p-4"
    onClick={onSelect}
  >
    <span className="sr-only">{formatSymbolTemplate(messages.priceCard.selectSymbol, symbol)}</span>
    <span className="flex items-start justify-between gap-2 font-mono text-lg font-bold">
      <span>{viewModel.displaySymbol}</span>
      <span
        className={`border border-[#111111] px-1.5 py-0.5 text-[10px] font-black shadow-[2px_2px_0_0_#111111] ${
          viewModel.isSubscribed ? "bg-[#88D498]" : "bg-[#E4E3E0]"
        }`}
      >
        {viewModel.statusText}
      </span>
    </span>
    <span
      className={`my-1 font-['Space_Grotesk'] text-2xl font-black tracking-tight transition-colors duration-150 sm:text-3xl ${tickerExists ? priceClassName : "text-[#111111]"}`}
      aria-label={formatSymbolTemplate(messages.priceCard.priceAriaLabel, symbol)}
      aria-live="off"
    >
      {tickerExists ? `$${viewModel.priceText}` : "---"}
    </span>
    <span className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 pr-12 sm:pr-14">
      <span className="flex min-w-0 flex-col">
        <span className={buildNameClassName(viewModel.isActive)}>{displayName || symbol}</span>
        <span className="mt-1 font-mono text-[10px] font-bold text-[#6B665C] uppercase">
          {viewModel.updatedText}
        </span>
      </span>
      <span
        className={`mb-11 justify-self-end bg-[#111111] px-1.5 py-0.5 font-mono text-xs font-bold whitespace-nowrap sm:mb-0 ${
          tickerExists ? changeClassName : "text-[#6B665C]"
        }`}
      >
        {viewModel.changeText ?? messages.priceCard.emptyChangePercent}
      </span>
    </span>
  </button>
);

type SubscriptionToggleProps = {
  symbol: MarketSymbol;
  viewModel: PriceCardViewModel;
  messages: Messages;
  onSubscribe: () => void;
  onUnsubscribe: () => void;
};

const SubscriptionToggle = ({
  symbol,
  viewModel,
  messages,
  onSubscribe,
  onUnsubscribe,
}: SubscriptionToggleProps) => (
  <button
    type="button"
    className={`absolute right-3 bottom-3 z-20 min-h-10 min-w-10 sm:right-4 sm:bottom-4 ${subscribeButtonClassName} ${viewModel.isSubscribed ? "bg-white hover:bg-[#FF6B6B]" : "bg-[#111111] text-white hover:bg-[#88D498]"}`}
    aria-label={formatSymbolTemplate(
      viewModel.isSubscribed
        ? messages.priceCard.unsubscribeAriaLabel
        : messages.priceCard.subscribeAriaLabel,
      symbol,
    )}
    aria-pressed={viewModel.isSubscribed}
    onClick={() => {
      if (viewModel.isSubscribed) {
        onUnsubscribe();
        return;
      }
      onSubscribe();
    }}
    title={
      viewModel.isSubscribed
        ? messages.priceCard.unsubscribeTitle
        : messages.priceCard.subscribeTitle
    }
  >
    {viewModel.isSubscribed ? "■" : "▶"}
  </button>
);

/**
 * 単一銘柄の価格を表示する
 * 対象銘柄だけを購読する
 */
const PriceCardComponent = ({ symbol, displayName }: PriceCardProps) => {
  const { locale, messages } = useI18n();
  const ticker = useMarketDataStore((state) => state.tickers[symbol]);
  const isActive = useMarketUiStore((state) => state.activeSymbol === symbol);
  const isSubscribed = useMarketUiStore((state) => state.subscribedSymbols.includes(symbol));
  const setActiveSymbol = useMarketUiStore((state) => state.setActiveSymbol);
  const addSubscribedSymbol = useMarketUiStore((state) => state.addSubscribedSymbol);
  const removeSubscribedSymbol = useMarketUiStore((state) => state.removeSubscribedSymbol);
  const viewModel = buildPriceCardViewModel(
    symbol,
    ticker ?? null,
    isActive,
    isSubscribed,
    locale,
    messages,
  );
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!ticker?.timestamp) return;

    setFlash(true);
    const timerId = window.setTimeout(() => setFlash(false), 300);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [ticker?.timestamp]);

  const cardClassName = buildPriceCardClassName(viewModel.isActive, viewModel.isSubscribed);
  const changeClassName = buildChangeClassName(viewModel.isPositive, viewModel.changeText);
  const priceFlashClassName = buildPriceFlashClassName(
    flash,
    viewModel.isPositive,
    viewModel.changeText,
  );

  return (
    <article className={cardClassName}>
      <PriceCardBody
        symbol={symbol}
        displayName={displayName}
        tickerExists={Boolean(ticker)}
        viewModel={viewModel}
        messages={messages}
        priceClassName={priceFlashClassName}
        changeClassName={changeClassName}
        onSelect={() => setActiveSymbol(symbol)}
      />
      {viewModel.isActive ? (
        <span className="pointer-events-none absolute -top-1 -right-1 z-30 border-b-2 border-l-2 border-[#111111] bg-white px-2 text-[10px] font-black text-[#111111] uppercase">
          {viewModel.selectionText}
        </span>
      ) : null}
      <SubscriptionToggle
        symbol={symbol}
        viewModel={viewModel}
        messages={messages}
        onSubscribe={() => addSubscribedSymbol(symbol)}
        onUnsubscribe={() => removeSubscribedSymbol(symbol)}
      />
      {!viewModel.isSubscribed ? (
        <div className="pointer-events-none absolute inset-0 z-0 bg-[repeating-linear-gradient(135deg,transparent_0,transparent_4px,rgba(0,0,0,0.08)_4px,rgba(0,0,0,0.08)_5px)] opacity-50" />
      ) : null}
    </article>
  );
};

export const PriceCard = memo(PriceCardComponent);
