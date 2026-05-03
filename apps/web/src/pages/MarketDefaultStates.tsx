import { DashboardSkeleton } from "../components/market/DashboardSkeleton";
import { EmptyStatePanel } from "../components/ui/EmptyStatePanel";
import { useI18n } from "../i18n";
import type { AppViewState } from "./appViewState";

type MarketDefaultStatesProps = {
  viewState: AppViewState;
  onRetryBootstrap: () => void;
  onReconnect: () => void;
};

export const MarketDefaultStates = ({
  viewState,
  onRetryBootstrap,
  onReconnect,
}: MarketDefaultStatesProps) => {
  const { messages } = useI18n();

  return (
    <>
      {viewState.showSkeleton ? <DashboardSkeleton /> : null}

      {viewState.showBootstrapError ? (
        <EmptyStatePanel
          title={messages.emptyState.bootstrapErrorTitle}
          description={messages.emptyState.bootstrapErrorDescription}
          tone="danger"
          statusItems={[
            { label: messages.emptyState.api, value: messages.emptyState.failed },
            { label: messages.emptyState.ws, value: messages.emptyState.waiting },
          ]}
          actionLabel={messages.emptyState.retry}
          onAction={onRetryBootstrap}
        />
      ) : null}

      {viewState.showNoSymbols ? (
        <EmptyStatePanel
          title={messages.emptyState.noSymbolsTitle}
          description={messages.emptyState.noSymbolsDescription}
          tone="warning"
          statusItems={[
            { label: messages.emptyState.api, value: messages.emptyState.ready },
            { label: messages.emptyState.db, value: messages.emptyState.waiting },
          ]}
        />
      ) : null}

      {viewState.showWaitingDefault ? (
        <EmptyStatePanel
          title={messages.emptyState.waitingRealtimeTitle}
          description={messages.emptyState.waitingRealtimeDescription}
          tone="warning"
          statusItems={[
            { label: messages.emptyState.db, value: messages.emptyState.ready },
            { label: messages.emptyState.redis, value: messages.emptyState.waiting },
            { label: messages.emptyState.binance, value: messages.emptyState.waiting },
          ]}
          actionLabel={messages.emptyState.reconnect}
          onAction={onReconnect}
        />
      ) : null}

      {viewState.showSourceDownDefault ? (
        <EmptyStatePanel
          title={messages.emptyState.sourceDownTitle}
          description={messages.emptyState.sourceDownDescription}
          tone="danger"
          statusItems={[
            { label: messages.emptyState.api, value: messages.emptyState.ready },
            { label: messages.emptyState.db, value: messages.emptyState.ready },
            { label: messages.emptyState.binance, value: messages.emptyState.down },
          ]}
          actionLabel={messages.emptyState.reconnect}
          onAction={onReconnect}
        />
      ) : null}

      {viewState.showWsReconnectDefault ? (
        <EmptyStatePanel
          title={messages.emptyState.wsReconnectTitle}
          description={messages.emptyState.wsReconnectDescription}
          tone="warning"
          statusItems={[
            { label: messages.emptyState.binance, value: messages.emptyState.ready },
            { label: messages.emptyState.redis, value: messages.emptyState.ready },
            { label: messages.emptyState.ws, value: messages.emptyState.reconnecting },
          ]}
          actionLabel={messages.emptyState.reconnect}
          onAction={onReconnect}
        />
      ) : null}
    </>
  );
};
