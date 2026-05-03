type AppViewStateInput = {
  isBootstrapLoading: boolean;
  isBootstrapError: boolean;
  symbolCount: number;
  tickerCount: number;
  sourceStatus: "up" | "down" | null;
  wsStatus: "connecting" | "open" | "reconnecting" | "closed" | "error";
};

export type AppViewState = {
  showSkeleton: boolean;
  showBootstrapError: boolean;
  showNoSymbols: boolean;
  showDashboard: boolean;
  showWaitingDefault: boolean;
  showSourceDownDefault: boolean;
  showWsReconnectDefault: boolean;
};

// 画面全体の表示状態を判定する
export const buildAppViewState = ({
  isBootstrapLoading,
  isBootstrapError,
  symbolCount,
  tickerCount,
  sourceStatus,
  wsStatus,
}: AppViewStateInput): AppViewState => {
  const hasSymbols = symbolCount > 0;
  const hasAnyTicker = tickerCount > 0;
  const canRenderLoadedState = !isBootstrapLoading && !isBootstrapError;
  const isWsUnavailable = wsStatus !== "open";

  return {
    showSkeleton: isBootstrapLoading,
    showBootstrapError: !isBootstrapLoading && isBootstrapError,
    showNoSymbols: canRenderLoadedState && !hasSymbols,
    showDashboard: canRenderLoadedState && hasSymbols,
    showWaitingDefault: canRenderLoadedState && hasSymbols && !hasAnyTicker,
    showSourceDownDefault: canRenderLoadedState && hasSymbols && sourceStatus === "down",
    showWsReconnectDefault:
      canRenderLoadedState &&
      hasSymbols &&
      hasAnyTicker &&
      sourceStatus === "up" &&
      isWsUnavailable,
  };
};
