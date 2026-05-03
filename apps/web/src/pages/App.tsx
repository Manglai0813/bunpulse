import { AppHeader } from "./AppHeader";
import { AppShell } from "./AppShell";
import { MarketDashboard } from "./MarketDashboard";
import { MarketDefaultStates } from "./MarketDefaultStates";
import { useMarketDashboardRuntime } from "./useMarketDashboardRuntime";

export const App = () => {
  const { symbols, systemStatus, viewState, refetchBootstrap, requestReconnect } =
    useMarketDashboardRuntime();

  return (
    <AppShell>
      <AppHeader />

      <MarketDefaultStates
        viewState={viewState}
        onRetryBootstrap={refetchBootstrap}
        onReconnect={requestReconnect}
      />

      {viewState.showDashboard ? (
        <MarketDashboard symbols={symbols} systemStatus={systemStatus} />
      ) : null}
    </AppShell>
  );
};
