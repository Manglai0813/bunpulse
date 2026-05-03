import type { MarketSymbol, ServerEvent, TickerSnapshot, WsErrorCode } from "@bunpulse/shared";
import type { ServerWebSocket } from "bun";

type ClientSocket = ServerWebSocket<unknown>;

type ClientMeta = {
  lastSeenAt: number;
};

const MAX_SUBSCRIPTIONS_PER_CLIENT = 10;

export type ConnectionManagerOptions = {
  onFirstSubscribe: (symbol: MarketSymbol) => Promise<void> | void;
  onLastUnsubscribe: (symbol: MarketSymbol) => Promise<void> | void;
  isSymbolAllowed: (symbol: MarketSymbol) => boolean;
};

export type SubscribeResult =
  | { ok: true; changed: boolean }
  | { ok: false; code: WsErrorCode | "CLIENT_NOT_FOUND" };

export type ConnectionManagerStats = {
  clientCount: number;
  activeSymbolCount: number;
};

/**
 * 接続状態を管理するクラス
 * 購読情報と心拍時刻を保持する
 */
export class ConnectionManager {
  #clientSubscriptions = new Map<ClientSocket, Set<MarketSymbol>>();
  #symbolSubscribers = new Map<MarketSymbol, Set<ClientSocket>>();
  #clientMeta = new Map<ClientSocket, ClientMeta>();

  constructor(private readonly options: ConnectionManagerOptions) {}

  // 接続数と購読中銘柄数を返す
  getStats(): ConnectionManagerStats {
    return {
      clientCount: this.#clientSubscriptions.size,
      activeSymbolCount: this.#symbolSubscribers.size,
    };
  }

  // 接続を登録する
  async addClient(ws: ClientSocket) {
    await this.cleanupClient(ws);
    this.#clientSubscriptions.set(ws, new Set());
    this.#clientMeta.set(ws, { lastSeenAt: Date.now() });
  }

  // 心拍時刻を更新する
  touchClient(ws: ClientSocket) {
    const meta = this.#clientMeta.get(ws);
    if (!meta) return false;
    meta.lastSeenAt = Date.now();
    return true;
  }

  // 銘柄購読を登録する
  async subscribe(ws: ClientSocket, symbol: MarketSymbol): Promise<SubscribeResult> {
    if (!this.options.isSymbolAllowed(symbol)) {
      return { ok: false, code: "SYMBOL_NOT_ALLOWED" };
    }

    const clientSymbols = this.#clientSubscriptions.get(ws);
    if (!clientSymbols) {
      return { ok: false, code: "CLIENT_NOT_FOUND" };
    }

    if (clientSymbols.has(symbol)) {
      return { ok: true, changed: false };
    }

    if (clientSymbols.size >= MAX_SUBSCRIPTIONS_PER_CLIENT) {
      return { ok: false, code: "SUBSCRIPTION_LIMIT_EXCEEDED" };
    }

    clientSymbols.add(symbol);

    let subscribers = this.#symbolSubscribers.get(symbol);
    if (!subscribers) {
      subscribers = new Set();
      this.#symbolSubscribers.set(symbol, subscribers);
      await this.options.onFirstSubscribe(symbol);
    }

    subscribers.add(ws);
    return { ok: true, changed: true };
  }

  // 銘柄購読を解除する
  async unsubscribe(ws: ClientSocket, symbol: MarketSymbol) {
    const clientSymbols = this.#clientSubscriptions.get(ws);
    if (!clientSymbols || !clientSymbols.has(symbol)) {
      return { ok: true, changed: false };
    }

    clientSymbols.delete(symbol);
    await this.removeSubscriber(ws, symbol);

    return { ok: true, changed: true };
  }

  // 接続に紐づく参照を解放する
  async cleanupClient(ws: ClientSocket) {
    const clientSymbols = this.#clientSubscriptions.get(ws);
    if (clientSymbols) {
      for (const symbol of clientSymbols) {
        await this.removeSubscriber(ws, symbol);
      }
    }

    this.#clientSubscriptions.delete(ws);
    this.#clientMeta.delete(ws);
  }

  // 購読者へ送信する
  async broadcast(symbol: MarketSymbol, snapshot: TickerSnapshot) {
    const subscribers = this.#symbolSubscribers.get(symbol);
    if (!subscribers) return;

    const event: ServerEvent = {
      event: "ticker_update",
      data: snapshot,
    };
    const payload = JSON.stringify(event);
    const failedSockets: ClientSocket[] = [];

    for (const ws of subscribers) {
      try {
        ws.send(payload);
      } catch {
        failedSockets.push(ws);
      }
    }

    for (const ws of failedSockets) {
      await this.cleanupClient(ws);
    }
  }

  // 期限切れ接続を削除する
  async cleanupStaleClients(now: number, timeoutMs: number) {
    for (const [ws, meta] of this.#clientMeta) {
      if (now - meta.lastSeenAt > timeoutMs) {
        ws.close();
        await this.cleanupClient(ws);
      }
    }
  }

  // 銘柄購読者を削除する
  private async removeSubscriber(ws: ClientSocket, symbol: MarketSymbol) {
    const subscribers = this.#symbolSubscribers.get(symbol);
    if (!subscribers) return;

    subscribers.delete(ws);

    if (subscribers.size === 0) {
      this.#symbolSubscribers.delete(symbol);
      await this.options.onLastUnsubscribe(symbol);
    }
  }
}
