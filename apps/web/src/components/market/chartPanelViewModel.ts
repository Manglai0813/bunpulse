import { type Messages, formatChartPointCount } from "../../i18n";
import type { WsStatus } from "../../store/useMarketDataStore";

export type ChartPoint = {
  time: number;
  value: number;
};

/**
 * チャート見出しの表示内容を組み立てる
 */
export const buildChartPanelHeader = (
  activeSymbol: string | null,
  points: ChartPoint[],
  isSubscribed: boolean,
  messages: Messages,
) => {
  if (!activeSymbol) {
    return {
      title: messages.chart.defaultTitle,
      subtitle: messages.chart.waitingData,
    };
  }

  if (!isSubscribed) {
    return {
      title: activeSymbol,
      subtitle: messages.chart.unsubscribed,
    };
  }

  return {
    title: activeSymbol,
    subtitle:
      points.length > 0
        ? formatChartPointCount(points.length, messages)
        : messages.chart.waitingData,
  };
};

/**
 * チャート内の既定表示を組み立てる
 */
export const buildChartEmptyState = (
  activeSymbol: string | null,
  points: ChartPoint[],
  isSubscribed: boolean,
  wsStatus: WsStatus,
  messages: Messages,
) => {
  if (!activeSymbol) {
    return {
      title: messages.chart.symbolWaitingTitle,
      description: messages.chart.symbolWaitingDescription,
    };
  }

  if (!isSubscribed && points.length > 0) {
    return {
      title: messages.chart.unsubscribed,
      description: messages.chart.unsubscribeDescription,
    };
  }

  if (wsStatus !== "open") {
    return {
      title: messages.chart.reconnectingTitle,
      description: messages.chart.reconnectingDescription,
    };
  }

  return {
    title: messages.chart.waitingTitle,
    description: messages.chart.waitingDescription,
  };
};
