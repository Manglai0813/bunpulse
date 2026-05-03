# BunPulse設計文書Part2

## 1 概要

この文書はBunPulseのデータモデルと実行時状態を定義する。
方針は内存優先、最小永続化、通信契約の一貫性である。

## 2 共通データモデル

内部相場データはTickerSnapshotに統一する。

```ts
export type TickerSnapshot = {
  symbol: MarketSymbol;
  price: string;
  changePercent: string;
  timestamp: number;
};
```

規則。

1. symbolは大文字英数字とする。
2. priceは精度保持のためstringとする。
3. changePercentは符号なしの表示記号を持たない数値文字列とする。
4. UIは正の値へプラス記号とパーセント記号を付ける。
5. timestampはイベント時刻をミリ秒で保持する。

## 3 Redis設計

Redisは最新スナップショット保存とリアルタイム配信を担当する。

### 3.1 最新スナップショット

キー形式。

```text
bunpulse:ticker:BTCUSDT
```

値形式。

```json
{
  "symbol": "BTCUSDT",
  "price": "65123.45",
  "changePercent": "2.34",
  "timestamp": 1713433821000
}
```

TTL。

```text
60秒
```

理由。
古い価格を初期表示へ使い続けないため。

### 3.2 リアルタイム配信チャンネル

チャンネル形式。

```text
bunpulse:channel:ticker:BTCUSDT
```

用途。
GatewayからConnectionManagerへ最新TickerSnapshotを届ける。

### 3.3 システムイベントチャンネル

チャンネル形式。

```text
bunpulse:channel:system
```

用途。
Binance接続状態などのsource_statusを届ける。

## 4 PostgreSQL設計

MVPではmarket_symbolsだけを作成する。
高頻度相場データはPostgreSQLへ保存しない。

テーブル。

```text
market_symbols
```

列。

```text
id
symbol
display_name
is_active
created_at
updated_at
```

制約。

1. symbolは一意とする。
2. symbolはNULL不可とする。
3. display_nameはNULL不可とする。
4. is_activeはNULL不可で既定値trueとする。
5. updated_atはアプリケーション層で更新する。

後続拡張。
watchlistsはMVPでは作成しない。
ユーザー認証を導入する段階で再設計する。

## 5 バックエンド実行時状態

ConnectionManagerは次の状態を保持する。

```ts
type ClientMeta = {
  lastSeenAt: number;
};
```

```ts
type ConnectionState = {
  clientSubscriptions: Map<WebSocket, Set<MarketSymbol>>;
  symbolSubscribers: Map<MarketSymbol, Set<WebSocket>>;
  clientMeta: Map<WebSocket, ClientMeta>;
};
```

責務。

1. 接続を登録する。
2. 購読を登録する。
3. 退購読を処理する。
4. 切断時に参照を解放する。
5. ping受信時にlastSeenAtを更新する。
6. 送信失敗時にcleanupClientを実行する。

Redis subscribeはsymbolSubscribersの件数がゼロから一になった時に行う。
Redis unsubscribeはsymbolSubscribersの件数が一からゼロになった時に行う。

## 6 フロントエンド状態

Zustandは高頻度なクライアント状態を管理する。

```ts
export type WsStatus =
  | "connecting"
  | "open"
  | "reconnecting"
  | "closed"
  | "error";
```

```ts
export type MarketState = {
  tickers: Record<string, TickerSnapshot>;
  activeSymbol: MarketSymbol | null;
  subscribedSymbols: MarketSymbol[];
  wsStatus: WsStatus;
  updateTicker: (ticker: TickerSnapshot) => void;
  setActiveSymbol: (symbol: MarketSymbol | null) => void;
  addSubscribedSymbol: (symbol: MarketSymbol) => void;
  removeSubscribedSymbol: (symbol: MarketSymbol) => void;
  setWsStatus: (status: WsStatus) => void;
};
```

規則。

1. activeSymbolは現在のチャート焦点を表す。
2. subscribedSymbolsは接続復旧時に再送する期待購読状態を表す。
3. PriceCardはstate.tickers[symbol]だけをselectorで購読する。
4. updateTickerは完全なTickerSnapshotだけを受け取る。
5. チャート点数は上限を持つ。

## 7 チャート状態

MVPでは折線チャートを対象とする。
標準K線のOHLC集計は後続拡張とする。

点数上限。

```text
MAX_CHART_POINTS 300
```
