import type { SystemStatusSuccessResponse } from "@bunpulse/shared";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { fetchMarketBootstrap, getWebSocketUrl } from "../api/bootstrap";
import { fetchSystemStatus } from "../api/systemStatus";
import { shouldOpenMarketSocket, useMarketSocket } from "../hooks/useMarketSocket";
import { useMarketDataStore } from "../store/useMarketDataStore";
import { useMarketUiStore } from "../store/useMarketUiStore";
import { buildAppViewState } from "./appViewState";

export type MarketDashboardRuntime = {
  symbols: ReturnType<typeof useMarketDataStore.getState>["symbols"];
  systemStatus: SystemStatusSuccessResponse["data"] | null;
  viewState: ReturnType<typeof buildAppViewState>;
  refetchBootstrap: () => void;
  requestReconnect: () => void;
};

export const useMarketDashboardRuntime = (): MarketDashboardRuntime => {
  const symbols = useMarketDataStore((state) => state.symbols);
  const tickers = useMarketDataStore((state) => state.tickers);
  const wsStatus = useMarketDataStore((state) => state.wsStatus);
  const setBootstrapData = useMarketDataStore((state) => state.setBootstrapData);
  const initializeMarketUi = useMarketUiStore((state) => state.initializeMarketUi);
  const requestReconnect = useMarketUiStore((state) => state.requestReconnect);

  const bootstrapQuery = useQuery({
    queryKey: ["market-bootstrap"],
    queryFn: () => fetchMarketBootstrap(),
  });

  useMarketSocket(
    getWebSocketUrl(),
    shouldOpenMarketSocket(
      bootstrapQuery.isSuccess,
      bootstrapQuery.data?.data.symbols.length ?? symbols.length,
    ),
  );

  const systemStatusQuery = useQuery({
    queryKey: ["system-status"],
    queryFn: () => fetchSystemStatus(),
    refetchInterval: 3000,
  });

  useEffect(() => {
    if (!bootstrapQuery.data) return;
    setBootstrapData(bootstrapQuery.data.data.symbols, bootstrapQuery.data.data.snapshots);
    initializeMarketUi(bootstrapQuery.data.data.symbols);
  }, [bootstrapQuery.data, initializeMarketUi, setBootstrapData]);

  const sourceStatus = systemStatusQuery.data?.data.sourceStatus?.status ?? null;
  const viewState = buildAppViewState({
    isBootstrapLoading: bootstrapQuery.isLoading,
    isBootstrapError: bootstrapQuery.isError,
    symbolCount: symbols.length,
    tickerCount: Object.keys(tickers).length,
    sourceStatus,
    wsStatus,
  });

  return {
    symbols,
    systemStatus: systemStatusQuery.data?.data ?? null,
    viewState,
    refetchBootstrap: () => {
      void bootstrapQuery.refetch();
    },
    requestReconnect,
  };
};
