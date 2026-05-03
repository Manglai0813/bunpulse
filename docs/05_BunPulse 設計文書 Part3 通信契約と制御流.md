# BunPulse設計文書Part3

## 1 概要

この文書はBunPulseの通信契約と主要制御流を定義する。
フロントエンドはRedisチャンネルを知らず、symbolだけをサーバーへ送る。
サーバーはsymbolを検証し、内部でRedisチャンネルへ変換する。

## 2 WebSocket契約

### 2.1 ClientCommand

```ts
export type ClientCommand =
  | { action: "subscribe"; symbol: MarketSymbol }
  | { action: "unsubscribe"; symbol: MarketSymbol }
  | { action: "ping"; timestamp: number };
```

例。

```json
{ "action": "subscribe", "symbol": "BTCUSDT" }
```

```json
{ "action": "unsubscribe", "symbol": "BTCUSDT" }
```

```json
{ "action": "ping", "timestamp": 1713433821000 }
```

### 2.2 ServerEvent

```ts
export type ServerEvent =
  | { event: "ticker_update"; data: TickerSnapshot }
  | { event: "subscribed"; symbol: MarketSymbol }
  | { event: "unsubscribed"; symbol: MarketSymbol }
  | { event: "pong"; timestamp: number }
  | { event: "source_status"; source: "binance"; status: "up" | "down"; timestamp: number }
  | { event: "error"; code: ErrorCode; message: string };
```

例。

```json
{
  "event": "ticker_update",
  "data": {
    "symbol": "BTCUSDT",
    "price": "65123.45",
    "changePercent": "2.34",
    "timestamp": 1713433821000
  }
}
```

```json
{ "event": "subscribed", "symbol": "BTCUSDT" }
```

```json
{ "event": "unsubscribed", "symbol": "BTCUSDT" }
```

```json
{ "event": "pong", "timestamp": 1713433821000 }
```

```json
{
  "event": "source_status",
  "source": "binance",
  "status": "down",
  "timestamp": 1713433821000
}
```

```json
{
  "event": "error",
  "code": "INVALID_JSON",
  "message": "Invalid JSON message"
}
```

## 3 エラーコード

MVPで扱うエラーコード。

```text
INVALID_JSON
INVALID_MESSAGE
SYMBOL_NOT_ALLOWED
SUBSCRIPTION_LIMIT_EXCEEDED
INTERNAL_ERROR
```

## 4 REST API

### 4.1 GET api v1 market bootstrap

目的。
初期表示に必要なsymbol一覧と最新スナップショットを一度で取得する。

成功例。

```json
{
  "success": true,
  "data": {
    "symbols": [
      { "symbol": "BTCUSDT", "displayName": "Bitcoin" },
      { "symbol": "ETHUSDT", "displayName": "Ethereum" },
      { "symbol": "BNBUSDT", "displayName": "BNB" },
      { "symbol": "SOLUSDT", "displayName": "Solana" },
      { "symbol": "XRPUSDT", "displayName": "XRP" }
    ],
    "snapshots": [
      {
        "symbol": "BTCUSDT",
        "price": "65123.45",
        "changePercent": "2.34",
        "timestamp": 1713433821000
      }
    ]
  }
}
```

失敗例。

```json
{
  "success": false,
  "error": {
    "code": "DATABASE_UNAVAILABLE",
    "message": "Failed to load bootstrap data"
  }
}
```

## 5 標準制御流

1. webはbootstrap APIを呼び出す。
2. apiはmarket_symbolsからis_activeがtrueのsymbolを返す。
3. apiはRedisのbunpulse:tickerから最新スナップショットを取得する。
4. webはsymbolsとsnapshotsをZustandへ反映する。
5. webはWebSocketへ接続する。
6. 接続成功後、webはsubscribedSymbolsに基づいてsubscribeを送る。
7. apiはClientCommandをZodで検証する。
8. apiはsymbolがmarket_symbolsに存在し有効であることを確認する。
9. ConnectionManagerは購読状態を登録する。
10. 対象symbolの購読者がゼロから一になった場合だけRedis subscribeを行う。
11. GatewayはBinanceデータをTickerSnapshotへ変換する。
12. Routingはsymbolごとに200msでスロットリングする。
13. Redisへsnapshot保存とPub/Sub発行を行う。
14. ConnectionManagerは該当symbolのクライアントへticker_updateを送る。
15. webはServerEventをZodで検証してからZustandを更新する。

## 6 接続URL

開発環境。

```text
ws://localhost:3000/ws
```

本番想定。

```text
wss://api.example.com/ws
```

## 7 制約

1. クライアントはRedisチャンネル名を送らない。
2. subscribe成功時はsubscribedを返す。
3. unsubscribe成功時はunsubscribedを返す。
4. 不正メッセージはerrorを返す。
5. ひとつの接続あたり最大購読数は10とする。
