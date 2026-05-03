import {
  type MarketSymbol,
  type ServerEvent,
  type TickerSnapshot,
  clientCommandSchema,
  serverEventSchema,
} from "@bunpulse/shared";
import { useEffect, useRef } from "react";
import { useMarketDataStore } from "../store/useMarketDataStore";
import { useMarketUiStore } from "../store/useMarketUiStore";

const PING_INTERVAL_MS = 30_000;
const MAX_RECONNECT_DELAY_MS = 30_000;

export const diffSubscribedSymbols = (
  previousSymbols: MarketSymbol[],
  nextSymbols: MarketSymbol[],
) => {
  const previousSet = new Set(previousSymbols);
  const nextSet = new Set(nextSymbols);

  const subscribeSymbols: MarketSymbol[] = [];
  const unsubscribeSymbols: MarketSymbol[] = [];

  for (const symbol of nextSymbols) {
    if (!previousSet.has(symbol)) {
      subscribeSymbols.push(symbol);
    }
  }

  for (const symbol of previousSymbols) {
    if (!nextSet.has(symbol)) {
      unsubscribeSymbols.push(symbol);
    }
  }

  return {
    subscribeSymbols,
    unsubscribeSymbols,
  };
};

export const parseTickerUpdateMessage = (rawData: string): TickerSnapshot | null => {
  const event = parseServerEventMessage(rawData);
  if (event?.event !== "ticker_update") return null;
  return event.data;
};

export const parseServerEventMessage = (rawData: string): ServerEvent | null => {
  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(rawData) as unknown;
  } catch {
    return null;
  }

  const parsedEvent = serverEventSchema.safeParse(parsedJson);
  if (!parsedEvent.success) {
    return null;
  }

  return parsedEvent.data;
};

export const buildSubscriptionCommands = (
  previousSymbols: MarketSymbol[],
  nextSymbols: MarketSymbol[],
) => {
  const { subscribeSymbols, unsubscribeSymbols } = diffSubscribedSymbols(
    previousSymbols,
    nextSymbols,
  );

  return [
    ...subscribeSymbols.map((symbol) => ({
      action: "subscribe" as const,
      symbol,
    })),
    ...unsubscribeSymbols.map((symbol) => ({
      action: "unsubscribe" as const,
      symbol,
    })),
  ];
};

export const shouldSyncSubscriptions = (readyState: number | null, openState: number) =>
  readyState === openState;

export const shouldOpenMarketSocket = (isBootstrapSuccess: boolean, symbolCount: number) =>
  isBootstrapSuccess && symbolCount > 0;

export const useMarketSocket = (url: string, enabled = true) => {
  const socketRef = useRef<WebSocket | null>(null);
  const reconnectAttemptRef = useRef(0);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const subscribedSymbolsRef = useRef<MarketSymbol[]>([]);
  const previousSubscribedSymbolsRef = useRef<MarketSymbol[]>([]);

  const subscribedSymbols = useMarketUiStore((state) => state.subscribedSymbols);
  const reconnectRequestId = useMarketUiStore((state) => state.reconnectRequestId);
  const updateTicker = useMarketDataStore((state) => state.updateTicker);
  const setWsStatus = useMarketDataStore((state) => state.setWsStatus);

  useEffect(() => {
    subscribedSymbolsRef.current = subscribedSymbols;
  }, [subscribedSymbols]);

  useEffect(() => {
    let isDisposed = false;

    if (!enabled) {
      setWsStatus("closed");
      return;
    }

    const stopPing = () => {
      if (!pingTimerRef.current) return;
      clearInterval(pingTimerRef.current);
      pingTimerRef.current = null;
    };

    const sendCommand = (command: unknown) => {
      const parsedCommand = clientCommandSchema.safeParse(command);
      if (!parsedCommand.success) return;

      if (socketRef.current?.readyState !== WebSocket.OPEN) return;
      socketRef.current.send(JSON.stringify(parsedCommand.data));
    };

    const startPing = () => {
      stopPing();
      pingTimerRef.current = setInterval(() => {
        sendCommand({
          action: "ping",
          timestamp: Date.now(),
        });
      }, PING_INTERVAL_MS);
    };

    const sendSubscriptions = (symbols: MarketSymbol[]) => {
      for (const symbol of symbols) {
        sendCommand({
          action: "subscribe",
          symbol,
        });
      }
    };

    const scheduleReconnect = () => {
      if (isDisposed) return;
      setWsStatus("reconnecting");

      const attempt = reconnectAttemptRef.current;
      const delay = Math.min(1000 * 2 ** attempt, MAX_RECONNECT_DELAY_MS);
      const jitter = Math.floor(Math.random() * 500);
      reconnectAttemptRef.current = attempt + 1;

      reconnectTimerRef.current = setTimeout(() => {
        connect();
      }, delay + jitter);
    };

    const connect = () => {
      setWsStatus("connecting");
      const socket = new WebSocket(url);
      socketRef.current = socket;

      socket.onopen = () => {
        reconnectAttemptRef.current = 0;
        setWsStatus("open");
        startPing();
        sendSubscriptions(subscribedSymbolsRef.current);
        previousSubscribedSymbolsRef.current = subscribedSymbolsRef.current;
      };

      socket.onmessage = (event) => {
        const rawData = typeof event.data === "string" ? event.data : "";
        if (!rawData) return;

        const serverEvent = parseServerEventMessage(rawData);
        if (!serverEvent) return;

        if (serverEvent.event === "ticker_update") {
          updateTicker(serverEvent.data, subscribedSymbolsRef.current);
          return;
        }

        if (serverEvent.event === "subscribed" || serverEvent.event === "unsubscribed") return;
        if (serverEvent.event === "error") return;
      };

      socket.onerror = () => {
        setWsStatus("error");
      };

      socket.onclose = () => {
        stopPing();
        scheduleReconnect();
      };
    };

    if (reconnectRequestId > 0) {
      reconnectAttemptRef.current = 0;
    }

    connect();

    return () => {
      isDisposed = true;
      stopPing();

      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }

      socketRef.current?.close();
      socketRef.current = null;
      setWsStatus("closed");
    };
  }, [url, enabled, updateTicker, setWsStatus, reconnectRequestId]);

  useEffect(() => {
    const socket = socketRef.current;
    const commands = buildSubscriptionCommands(
      previousSubscribedSymbolsRef.current,
      subscribedSymbols,
    );

    if (!socket || !shouldSyncSubscriptions(socket.readyState, WebSocket.OPEN)) return;

    previousSubscribedSymbolsRef.current = subscribedSymbols;

    for (const command of commands) {
      socket.send(JSON.stringify(command));
    }
  }, [subscribedSymbols]);
};
