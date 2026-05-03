import type { MarketSymbol, TickerSnapshot } from "@bunpulse/shared";
import type { AppLogger } from "../logger";
import { parseBinanceTicker } from "./binanceParser";

export type SourceStatus = "up" | "down";

export type BinanceTickerStreamOptions = {
  symbols: MarketSymbol[];
  onSnapshot: (snapshot: TickerSnapshot) => Promise<void> | void;
  onStatus: (status: SourceStatus) => Promise<void> | void;
  logger: AppLogger;
  reconnectDelayMs?: number;
  webSocketFactory?: (url: string) => WebSocket;
};

const BINANCE_STREAM_BASE_URL = "wss://stream.binance.com:9443/stream";
const DEFAULT_RECONNECT_DELAY_MS = 3000;

export const toBinanceMiniTickerStreamName = (symbol: MarketSymbol) =>
  `${symbol.toLowerCase()}@miniTicker`;

export const buildBinanceMiniTickerStreamUrl = (symbols: MarketSymbol[]) => {
  const streams = symbols.map(toBinanceMiniTickerStreamName).join("/");
  return `${BINANCE_STREAM_BASE_URL}?streams=${streams}`;
};

/**
 * Binance ticker streamを管理するクラス
 * WebSocket接続と再接続だけを担当する
 */
export class BinanceTickerStream {
  #webSocket: WebSocket | null = null;
  #reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  #stopped = false;
  readonly #symbols: MarketSymbol[];
  readonly #onSnapshot: BinanceTickerStreamOptions["onSnapshot"];
  readonly #onStatus: BinanceTickerStreamOptions["onStatus"];
  readonly #logger: AppLogger;
  readonly #reconnectDelayMs: number;
  readonly #webSocketFactory: (url: string) => WebSocket;

  constructor(options: BinanceTickerStreamOptions) {
    this.#symbols = options.symbols;
    this.#onSnapshot = options.onSnapshot;
    this.#onStatus = options.onStatus;
    this.#logger = options.logger;
    this.#reconnectDelayMs = options.reconnectDelayMs ?? DEFAULT_RECONNECT_DELAY_MS;
    this.#webSocketFactory = options.webSocketFactory ?? ((url) => new WebSocket(url));
  }

  // Binanceへ接続する
  start() {
    if (this.#symbols.length === 0) {
      this.#logger.warn("binance_stream_no_symbols");
      return;
    }

    this.#stopped = false;
    this.#connect();
  }

  // Binance接続を停止する
  stop() {
    this.#stopped = true;
    if (this.#reconnectTimer) {
      clearTimeout(this.#reconnectTimer);
      this.#reconnectTimer = null;
    }

    this.#webSocket?.close();
    this.#webSocket = null;
  }

  #connect() {
    const url = buildBinanceMiniTickerStreamUrl(this.#symbols);
    this.#logger.info({ streamCount: this.#symbols.length }, "binance_stream_connecting");
    const webSocket = this.#webSocketFactory(url);
    this.#webSocket = webSocket;

    webSocket.onopen = () => {
      this.#logger.info({ streamCount: this.#symbols.length }, "binance_stream_open");
      void this.#onStatus("up");
    };

    webSocket.onmessage = (event) => {
      if (typeof event.data !== "string") {
        this.#logger.warn({ reason: "non_string" }, "binance_stream_message_ignored");
        return;
      }

      void this.#handleMessage(event.data);
    };

    webSocket.onerror = () => {
      this.#logger.error("binance_stream_error");
      void this.#onStatus("down");
    };

    webSocket.onclose = (event) => {
      this.#logger.warn({ code: event.code, reason: event.reason }, "binance_stream_close");
      void this.#onStatus("down");
      this.#scheduleReconnect();
    };
  }

  async #handleMessage(rawMessage: string) {
    const snapshot = parseBinanceTicker(rawMessage);
    if (!snapshot) {
      this.#logger.warn("binance_stream_message_invalid");
      return;
    }

    await this.#onSnapshot(snapshot);
  }

  #scheduleReconnect() {
    if (this.#stopped || this.#reconnectTimer) return;

    this.#reconnectTimer = setTimeout(() => {
      this.#reconnectTimer = null;
      if (!this.#stopped) {
        this.#connect();
      }
    }, this.#reconnectDelayMs);
  }
}
