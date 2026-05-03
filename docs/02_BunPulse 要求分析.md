# BunPulse要求分析

## 1 目的

この文書はBunPulseのMVP要求を整理する。
本プロジェクトは学習目的であるが、実装品質は本番運用を意識する。
大きすぎる機能は避け、リアルタイム相場データの取得、分配、表示に必要な最小範囲へ集中する。

## 2 業務サブドメイン

### 2.1 データ取得ドメイン

目的。
外部相場データソースからデータを安定して取得し、内部標準形式へ変換する。

要求。

1. Binance WebSocketへ接続する。
2. MVPではBTCUSDTとETHUSDTなど少数の取引ペアを購読する。
3. Binanceの生データを検証する。
4. 内部形式であるTickerSnapshotへ変換する。
5. 外部接続が切断された場合は指数退避で再接続する。

### 2.2 メッセージ分配ドメイン

目的。
高頻度データを下流へ安全に流し、過剰な更新を抑える。

要求。

1. 変換済みのTickerSnapshotを受け取る。
2. symbolごとに最新値を保持する。
3. 200msごとにsymbol単位で最新スナップショットを発行する。
4. Redisへ最新スナップショットを保存する。
5. Redis Pub/Subへリアルタイムイベントを発行する。

### 2.3 クライアント接続ドメイン

目的。
ブラウザとのWebSocket接続を管理し、必要なsymbolだけを配信する。

要求。

1. WebSocket接続を受け付ける。
2. subscribeとunsubscribeを処理する。
3. クライアントから受け取る値はsymbolのみとする。
4. symbolを検証してから内部Redisチャンネルへ変換する。
5. pingを受け取りpongを返す。
6. 90秒間pingを受け取れない接続を閉じる。
7. 切断時は購読情報とRedis購読を解放する。

### 2.4 表示ドメイン

目的。
高頻度の価格更新を軽く表示し、不要なReact再描画を避ける。

要求。

1. 初期化APIで利用可能なsymbolと最新スナップショットを取得する。
2. WebSocketでリアルタイムイベントを受け取る。
3. 受信イベントはZodで検証してからZustandへ反映する。
4. PriceCardは対象symbolだけをselectorで購読する。
5. MVPではリアルタイム価格カードと折線チャートを対象とする。
6. 標準的なK線集計は後続拡張とする。

## 3 通信契約

### 3.1 クライアントからサーバー

```json
{ "action": "subscribe", "symbol": "BTCUSDT" }
```

```json
{ "action": "unsubscribe", "symbol": "BTCUSDT" }
```

```json
{ "action": "ping", "timestamp": 1713433821000 }
```

### 3.2 サーバーからクライアント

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
  "code": "SYMBOL_NOT_ALLOWED",
  "message": "Symbol is not available"
}
```

## 4 永続化要求

PostgreSQLはMVPでは取引ペアの公開可否だけを管理する。
高頻度相場データはPostgreSQLへ保存しない。

対象テーブル。

1. market_symbols

後続拡張。

1. watchlists
2. users
3. auth_sessions

## 5 異常系要求

1. 不正JSONを受け取ってもサーバーを落とさない。
2. 許可されていないsymbolは購読させない。
3. subscribe成功時はsubscribedを返す。
4. unsubscribe成功時はunsubscribedを返す。
5. Binance切断時はsource_statusを配信する。
6. WebSocket切断時はConnectionManagerの参照を解放する。
7. Redis購読者がゼロになったチャンネルはunsubscribeする。
8. フロントエンドは再接続後にsubscribedSymbolsを再送する。
