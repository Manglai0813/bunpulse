# BunPulse設計レビュー記録

## 1 目的

この文書はBunPulseの設計レビュー結果を記録する。
レビュー対象は計画、要求分析、設計文書、工程規約、具体設計である。
本レビューの目的は実装前に文書間の矛盾を解消し、MVP範囲を固定することである。

## 2 レビュー範囲

対象文書。

1. 00_BunPulse 開発プロセス
2. 01_project_plan
3. 02_requirements_analysis
4. 03_BunPulse 設計文書 Part1
5. 04_BunPulse 設計文書 Part2
6. 05_BunPulse 設計文書 Part3
7. 06_BunPulse 設計文書 Part4
8. 07_BunPulse 設計文書 Part5
9. 08_BunPulse 設計文書 モジュール一
10. 09_BunPulse 設計文書 モジュール二
11. 10_BunPulse 設計文書 モジュール三

## 3 レビュー観点

1. MVP範囲が過剰でないか。
2. 用語が統一されているか。
3. 通信契約が実装可能か。
4. Redisキーとチャンネルが統一されているか。
5. データモデルが一貫しているか。
6. PostgreSQLの責務が軽量であるか。
7. WebSocket接続の解放が設計されているか。
8. 再接続と購読復元が設計されているか。
9. フロントエンド再描画の抑制が設計されているか。
10. コード規約が実装可能な粒度であるか。

## 4 発見した問題

### 4.1 symbolとtopicの混在

問題。
一部文書でクライアントがtopicを送る設計になっていた。
別の文書ではBTCUSDTをtopicとして扱っていた。

判断。
クライアントはsymbolだけを送る。
Redisチャンネルはバックエンド内部で生成する。

### 4.2 Redis命名の不一致

問題。
Redisチャンネル名に複数の形式が存在していた。

判断。
次の形式へ統一する。

```text
bunpulse:ticker:SYMBOL
bunpulse:channel:ticker:SYMBOL
bunpulse:channel:system
```

### 4.3 Tickerデータ形式の不一致

問題。
圧縮フィールドと完全フィールドが混在していた。
changePercentの表示形式も統一されていなかった。

判断。
内部形式はTickerSnapshotに統一する。
changePercentはプラス記号とパーセント記号を含めない。
表示記号はUIで付与する。

### 4.4 WebSocketイベント不足

問題。
subscribe成功、unsubscribe成功、エラー、上流状態のイベントが不足していた。

判断。
ServerEventへ次を追加する。

```text
subscribed
unsubscribed
pong
source_status
error
```

### 4.5 心拍設定の余裕不足

問題。
クライアント30秒pingに対してサーバー45秒timeoutでは余裕が少なかった。

判断。
クライアントは30秒ごとにpingする。
サーバーは90秒未受信で切断する。

### 4.6 フロントエンド状態不足

問題。
再接続後の購読復元に必要なsubscribedSymbolsが不足していた。
接続状態を表示するwsStatusも不足していた。

判断。
ZustandにsubscribedSymbolsとwsStatusを追加する。
activeSymbolはチャート焦点として扱う。

### 4.7 PostgreSQL表名の責務不一致

問題。
system_configsという名前が実際の用途と合っていなかった。

判断。
MVPではmarket_symbolsだけを作成する。
watchlistsは後続拡張とする。

### 4.8 ConnectionManagerの機能不足

問題。
unsubscribe、touchClient、cleanupClient、送信失敗時の清理が不足していた。

判断。
ConnectionManagerは接続、購読、心拍、解放を一元管理する。
Redis subscribeとunsubscribeは購読者数の変化で実行する。

### 4.9 外部入力検証の不足

問題。
Gateway ParserでZod検証が不十分だった。
フロントエンド側のWebSocketイベント検証も明記が不足していた。

判断。
外部入力はunknownとして受け取り、Zodで検証する。
Binance入力と内部TickerSnapshotは別スキーマで扱う。

### 4.10 MVP範囲の膨張

問題。
watchlists、標準K線集計、大規模接続表現がMVP範囲を広げていた。

判断。
watchlistsは作成しない。
標準K線集計は後続拡張とする。
MVPでは価格カードとリアルタイム折線チャートを実装する。

## 5 修正結果

修正済み内容。

1. subscribeとunsubscribeはsymbolを受け取る形式へ統一した。
2. Redisキーとチャンネルをbunpulse名前空間へ統一した。
3. TickerSnapshotを共通データモデルとして定義した。
4. changePercentの内部形式を表示記号なしに統一した。
5. ServerEventへsubscribed、unsubscribed、pong、source_status、errorを追加した。
6. bootstrap APIを初期化APIとして定義した。
7. PostgreSQLはmarket_symbolsだけをMVP対象にした。
8. watchlistsを後続拡張へ移した。
9. ZustandへsubscribedSymbolsとwsStatusを追加した。
10. updateTickerは完全なTickerSnapshotだけを受け取る設計にした。
11. ConnectionManagerへunsubscribe、touchClient、cleanupClientを追加した。
12. Gateway ParserはunknownとZod検証を使う設計にした。
13. 心拍は30秒pingと90秒timeoutへ統一した。
14. 再接続はonclose起点で指数退避とjitterを使う設計にした。
15. 標準K線集計を後続拡張へ移した。
16. 工程規約を実装可能な表現へ調整した。

## 6 最終設計方針

### 6.1 MVPで作るもの

1. Binance WebSocket接続
2. TickerSnapshot変換
3. 200msスロットリング
4. Redisスナップショット保存
5. Redis Pub/Sub
6. market_symbols
7. bootstrap API
8. WebSocket subscribe
9. WebSocket unsubscribe
10. heartbeat
11. cleanupClient
12. フロントエンドZustand Store
13. WebSocket Hook
14. 価格カード
15. リアルタイム折線チャート

### 6.2 MVPで作らないもの

1. ユーザー認証
2. watchlistsのサーバー保存
3. 全量相場データ保存
4. 標準K線集計
5. 複数取引所対応
6. Kubernetes運用
7. 大規模監視基盤

## 7 実装前チェック

実装開始前に確認すること。

1. packages sharedから作る。
2. 通信契約を先に型とZodで固定する。
3. market_symbolsのDrizzle Schemaを作る。
4. Redisチャンネル生成関数をsharedで定義する。
5. ConnectionManagerはRedis実装へ直接依存しない。
6. WebSocket handlerはClientCommandを必ず検証する。
7. フロントエンドはServerEventを必ず検証する。
8. PriceCardは対象symbolだけをselectorで購読する。
9. チャート点数は上限を持つ。

## 8 レビュー結論

設計レビュー結果。

```text
修正後通過
```

判断。
現在の設計はMVPとして実装可能である。
文書間の主要な矛盾は解消済みである。
次の工程として実装タスクリストを作成し、実装へ進む。

## 9 残リスク

1. Binanceの実データ形式は実装時に再確認が必要である。
2. BunとElysiaのWebSocket型は実装時に調整が必要な可能性がある。
3. RedisクライアントのPub/Sub APIは選定ライブラリに依存する。
4. Lightweight Chartsの更新方式は実装時に実測が必要である。
5. 1GiB環境でのメモリ使用量は実装後に確認する必要がある。
