# BunPulse設計文書モジュール一

## 1 概要

この文書はapiアプリの中核設計を定義する。
対象はConnectionManager、Gateway Parser、スロットリング処理である。

## 2 ConnectionManager

ConnectionManagerはWebSocket接続、購読状態、心拍状態を管理する。
Redis接続の実処理は外部から渡されたcallbackへ委譲する。
これにより接続状態管理とRedis実装を分離する。

## 3 型

```ts
import type { ServerWebSocket } from "bun";
import type { MarketSymbol, TickerSnapshot } from "@bunpulse/shared";

type ClientSocket = ServerWebSocket<unknown>;

type ClientMeta = {
  lastSeenAt: number;
};

type ConnectionManagerOptions = {
  onFirstSubscribe: (symbol: MarketSymbol) => Promise<void> | void;
  onLastUnsubscribe: (symbol: MarketSymbol) => Promise<void> | void;
  isSymbolAllowed: (symbol: MarketSymbol) => boolean;
};
```

## 4 ConnectionManager骨子

```ts
/**
 * 接続状態を管理するクラス
 * 購読情報と心拍時刻を保持する
 */
export class ConnectionManager {
  #clientSubscriptions = new Map<ClientSocket, Set<MarketSymbol>>();
  #symbolSubscribers = new Map<MarketSymbol, Set<ClientSocket>>();
  #clientMeta = new Map<ClientSocket, ClientMeta>();

  constructor(private readonly options: ConnectionManagerOptions) {}

  // 接続を登録する
  addClient(ws: ClientSocket) {
    this.cleanupClient(ws);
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
  async subscribe(ws: ClientSocket, symbol: MarketSymbol) {
    if (!this.options.isSymbolAllowed(symbol)) {
      return { ok: false as const, code: "SYMBOL_NOT_ALLOWED" };
    }

    const clientSymbols = this.#clientSubscriptions.get(ws);
    if (!clientSymbols) {
      return { ok: false as const, code: "CLIENT_NOT_FOUND" };
    }

    if (clientSymbols.has(symbol)) {
      return { ok: true as const, changed: false };
    }

    clientSymbols.add(symbol);

    let subscribers = this.#symbolSubscribers.get(symbol);
    if (!subscribers) {
      subscribers = new Set();
      this.#symbolSubscribers.set(symbol, subscribers);
      await this.options.onFirstSubscribe(symbol);
    }

    subscribers.add(ws);
    return { ok: true as const, changed: true };
  }

  // 銘柄購読を解除する
  async unsubscribe(ws: ClientSocket, symbol: MarketSymbol) {
    const clientSymbols = this.#clientSubscriptions.get(ws);
    if (!clientSymbols || !clientSymbols.has(symbol)) {
      return { ok: true as const, changed: false };
    }

    clientSymbols.delete(symbol);
    await this.#removeSubscriber(ws, symbol);
    return { ok: true as const, changed: true };
  }

  // 接続に紐づく参照を解放する
  async cleanupClient(ws: ClientSocket) {
    const clientSymbols = this.#clientSubscriptions.get(ws);
    if (clientSymbols) {
      for (const symbol of clientSymbols) {
        await this.#removeSubscriber(ws, symbol);
      }
    }

    this.#clientSubscriptions.delete(ws);
    this.#clientMeta.delete(ws);
  }

  // 購読者へ送信する
  async broadcast(symbol: MarketSymbol, snapshot: TickerSnapshot) {
    const subscribers = this.#symbolSubscribers.get(symbol);
    if (!subscribers) return;

    const payload = JSON.stringify({
      event: "ticker_update",
      data: snapshot,
    });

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
  async #removeSubscriber(ws: ClientSocket, symbol: MarketSymbol) {
    const subscribers = this.#symbolSubscribers.get(symbol);
    if (!subscribers) return;

    subscribers.delete(ws);

    if (subscribers.size === 0) {
      this.#symbolSubscribers.delete(symbol);
      await this.options.onLastUnsubscribe(symbol);
    }
  }
}
```

## 5 Gateway Parser

Binanceの外部データはunknownとして扱う。
JSON解析後にZodで検証し、TickerSnapshotへ変換する。

```ts
import { z } from "zod";
import { tickerSnapshotSchema } from "@bunpulse/shared";

const binanceTickerSchema = z.object({
  s: z.string(),
  c: z.string(),
  P: z.string(),
  E: z.number(),
});

export const parseBinanceTicker = (rawJson: string) => {
  let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(rawJson) as unknown;
  } catch {
    return null;
  }

  const parsedTicker = binanceTickerSchema.safeParse(parsedJson);
  if (!parsedTicker.success) return null;

  const snapshot = {
    symbol: parsedTicker.data.s.toUpperCase(),
    price: parsedTicker.data.c,
    changePercent: parsedTicker.data.P,
    timestamp: parsedTicker.data.E,
  };

  const parsedSnapshot = tickerSnapshotSchema.safeParse(snapshot);
  if (!parsedSnapshot.success) return null;

  return parsedSnapshot.data;
};
```

## 6 スロットリング処理

スロットリング処理はsymbolごとに最新TickerSnapshotを保持する。
200msごとに最新値をRedisへ保存し、Pub/Subへ発行する。

責務。

1. 最新TickerSnapshotを保持する。
2. 200msごとにflushする。
3. bunpulse:ticker:SYMBOLへTTL60秒で保存する。
4. bunpulse:channel:ticker:SYMBOLへ発行する。
5. Redis失敗時は処理を落とさずログへ記録する。

## 7 WebSocket handlerとの関係

WebSocket handlerはClientCommandをZodで検証する。
subscribe成功時はsubscribedを返す。
unsubscribe成功時はunsubscribedを返す。
ping成功時はpongを返す。
不正入力時はerrorを返す。

ConnectionManagerへ直接Redisチャンネル名を渡さない。
ConnectionManagerはMarketSymbolを扱う。
