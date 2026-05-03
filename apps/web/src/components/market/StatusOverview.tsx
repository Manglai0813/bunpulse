import type { SystemStatusSuccessResponse } from "@bunpulse/shared";
import { type Messages, formatClientStatus, formatSubscriptionCount } from "../../i18n";
import { useI18n } from "../../i18n/useI18n";
import { type WsStatus, useMarketDataStore } from "../../store/useMarketDataStore";
import { useMarketUiStore } from "../../store/useMarketUiStore";
import { compactPanelFrameClassName, primaryActionButtonClassName } from "../../styles/classNames";

type SystemStatusData = SystemStatusSuccessResponse["data"];

type StatusOverviewViewModel = {
  activeSymbolText: string;
  subscriptionText: string;
  streamText: string;
  sourceText: string;
  infrastructureText: string;
  clientText: string;
};

export const buildStatusOverviewViewModel = (
  activeSymbol: string | null,
  subscribedSymbols: string[],
  totalSymbols: number,
  wsStatus: WsStatus,
  systemStatus: SystemStatusData | null,
  messages: Messages,
): StatusOverviewViewModel => {
  const isActiveSubscribed = activeSymbol ? subscribedSymbols.includes(activeSymbol) : false;
  const isSourceUp = systemStatus?.sourceStatus?.status === "up";
  const hasActiveServerSubscription = (systemStatus?.activeSymbolsCount ?? 0) > 0;
  const sourceText = !systemStatus
    ? messages.statusOverview.checkingSource
    : isSourceUp
      ? messages.statusOverview.sourceUp
      : messages.statusOverview.sourceWaiting;
  const infrastructureText = !systemStatus
    ? messages.statusOverview.checking
    : systemStatus.databaseEnabled && systemStatus.redisEnabled
      ? messages.statusOverview.infrastructureOk
      : messages.statusOverview.infrastructureWarning;
  const clientText = !systemStatus
    ? "0 clients"
    : formatClientStatus(systemStatus.wsClientCount, systemStatus.activeSymbolsCount);

  return {
    activeSymbolText: activeSymbol ?? messages.statusOverview.unknownSymbol,
    subscriptionText: formatSubscriptionCount(subscribedSymbols.length, totalSymbols),
    streamText:
      wsStatus !== "open"
        ? messages.statusOverview.waitingStream
        : !isSourceUp
          ? messages.statusOverview.waitingSource
          : isActiveSubscribed && hasActiveServerSubscription
            ? messages.statusOverview.streaming
            : messages.statusOverview.syncingSubscription,
    sourceText,
    infrastructureText,
    clientText,
  };
};

type StatusOverviewProps = {
  systemStatus: SystemStatusData | null;
};

export const StatusOverview = ({ systemStatus }: StatusOverviewProps) => {
  const { messages } = useI18n();
  const activeSymbol = useMarketUiStore((state) => state.activeSymbol);
  const subscribedSymbols = useMarketUiStore((state) => state.subscribedSymbols);
  const requestReconnect = useMarketUiStore((state) => state.requestReconnect);
  const totalSymbols = useMarketDataStore((state) => state.symbols.length);
  const wsStatus = useMarketDataStore((state) => state.wsStatus);
  const viewModel = buildStatusOverviewViewModel(
    activeSymbol,
    subscribedSymbols,
    totalSymbols,
    wsStatus,
    systemStatus,
    messages,
  );

  return (
    <section
      className={`flex flex-1 flex-col justify-between p-4 text-[#111111] ${compactPanelFrameClassName}`}
    >
      <div>
        <h2 className="mb-4 border-b-2 border-[#111111] pb-1 font-['Space_Grotesk'] text-lg font-black uppercase italic">
          {messages.statusOverview.title}
        </h2>
        <div className="space-y-4">
          <article className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-[#6B665C] uppercase">
              {messages.statusOverview.selectedSymbol}
            </span>
            <strong className="font-mono text-lg font-black">{viewModel.activeSymbolText}</strong>
          </article>
          <article className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-[#6B665C] uppercase">
              {messages.statusOverview.subscriptionCount}
            </span>
            <strong className="font-mono text-lg font-black text-[#74B9FF]">
              {viewModel.subscriptionText}
            </strong>
          </article>
          <article className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-[#6B665C] uppercase">
              {messages.statusOverview.connectionState}
            </span>
            <strong className="font-mono text-lg font-black text-[#88D498]">
              {viewModel.streamText}
            </strong>
          </article>
          <article className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-[#6B665C] uppercase">
              {messages.statusOverview.source}
            </span>
            <strong className="font-mono text-lg font-black">{viewModel.sourceText}</strong>
          </article>
          <article className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-[#6B665C] uppercase">
              {messages.statusOverview.infrastructure}
            </span>
            <strong className="font-mono text-lg font-black">{viewModel.infrastructureText}</strong>
          </article>
          <article className="flex flex-col">
            <span className="font-mono text-[10px] font-bold text-[#6B665C] uppercase">
              {messages.statusOverview.wsUsage}
            </span>
            <strong className="font-mono text-lg font-black">{viewModel.clientText}</strong>
          </article>
        </div>
      </div>
      <button
        type="button"
        className={`mt-8 w-full py-4 text-xl ${primaryActionButtonClassName}`}
        onClick={requestReconnect}
      >
        {messages.statusOverview.reconnect}
      </button>
    </section>
  );
};
