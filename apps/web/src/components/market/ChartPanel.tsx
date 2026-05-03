import { Suspense, lazy, memo } from "react";
import { useI18n } from "../../i18n/useI18n";
import { useMarketDataStore } from "../../store/useMarketDataStore";
import { useMarketUiStore } from "../../store/useMarketUiStore";
import { thinMicroChipClassName } from "../../styles/classNames";
import {
  type ChartPoint,
  buildChartEmptyState,
  buildChartPanelHeader,
} from "./chartPanelViewModel";

const EMPTY_POINTS: ChartPoint[] = [];
const LightweightLineChart = lazy(() =>
  import("./LightweightLineChart").then((module) => ({
    default: module.LightweightLineChart,
  })),
);

/**
 * 選択銘柄の折線チャートを描画する
 * 系列更新はactiveSymbolに限定する
 */
const ChartPanelComponent = () => {
  const { messages } = useI18n();
  const activeSymbol = useMarketUiStore((state) => state.activeSymbol);
  const isSubscribed = useMarketUiStore((state) =>
    activeSymbol ? state.subscribedSymbols.includes(activeSymbol) : false,
  );
  const wsStatus = useMarketDataStore((state) => state.wsStatus);
  const points = useMarketDataStore((state) =>
    activeSymbol ? (state.chartSeries[activeSymbol] ?? EMPTY_POINTS) : EMPTY_POINTS,
  );
  const header = buildChartPanelHeader(activeSymbol, points, isSubscribed, messages);
  const emptyState = buildChartEmptyState(activeSymbol, points, isSubscribed, wsStatus, messages);

  return (
    <section
      className="relative flex min-h-[360px] flex-1 flex-col border-4 border-[#111111] bg-white p-3 shadow-[7px_7px_0_0_#111111] sm:p-4 md:min-h-[400px] md:shadow-[10px_10px_0_0_#111111]"
      aria-label={messages.chart.chartAriaLabel}
    >
      <header className="z-10 mb-4 flex w-full flex-col items-start justify-between gap-2 border-b-2 border-dashed border-[#111111] pb-2 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="font-['Space_Grotesk'] text-lg font-black tracking-tight text-[#111111] uppercase sm:text-xl md:text-2xl">
            {header.title} {messages.chart.liveLine}
          </strong>
          <span className="border border-[#111111] bg-[#74B9FF] px-2 py-0.5 font-mono text-xs font-normal shadow-[2px_2px_0_0_#111111] sm:text-sm">
            {header.subtitle}
          </span>
        </div>
        <div className="flex flex-wrap gap-2 font-mono text-[10px] font-black uppercase">
          <span className={`bg-[#88D498] ${thinMicroChipClassName}`}>
            {messages.chart.realtimeInput}
          </span>
          <span className={`bg-white ${thinMicroChipClassName}`}>
            {messages.chart.sampledSeries} {messages.chart.intervalSuffix}
          </span>
        </div>
        {isSubscribed ? (
          <span
            className="relative ml-2 inline-flex h-3 w-3"
            aria-label={messages.chart.subscribedAriaLabel}
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#74B9FF] opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full border border-[#111111] bg-[#74B9FF]" />
          </span>
        ) : null}
      </header>
      <div className="relative flex min-h-72 flex-1 items-end overflow-hidden border-2 border-[#111111] bg-[#FFF8E8]/30 md:min-h-80">
        {!isSubscribed && points.length > 0 ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#FFF8E8]/80 backdrop-blur-sm">
            <div className="-rotate-2 border-4 border-[#111111] bg-white p-4 text-center shadow-[5px_5px_0_0_#111111]">
              <p className="mb-1 font-mono text-lg font-bold text-[#111111]">{emptyState.title}</p>
              <p className="text-sm font-semibold text-[#111111]/80">{emptyState.description}</p>
            </div>
          </div>
        ) : null}
        {points.length === 0 ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center">
            <div className="rotate-2 border-2 border-[#FFD23F] bg-[#FFD23F]/20 px-6 py-2 text-center font-mono font-bold text-[#111111] shadow-[3px_3px_0_0_#111111]">
              <p>{emptyState.title}</p>
              <p className="mt-1 text-xs font-semibold">{emptyState.description}</p>
            </div>
          </div>
        ) : null}
        <Suspense fallback={null}>
          <LightweightLineChart activeSymbol={activeSymbol} points={points} />
        </Suspense>
      </div>
    </section>
  );
};

export const ChartPanel = memo(ChartPanelComponent);
