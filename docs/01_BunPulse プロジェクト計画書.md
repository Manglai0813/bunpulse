# BunPulseプロジェクト計画書

## 1 概要

BunPulseはリアルタイム暗号資産相場データを取得し、スロットリングし、WebSocketでフロントエンドへ配信する学習目的のMVPである。
学習目的であっても、型安全、入力検証、接続解放、再接続、スロットリングを本番運用を意識した水準で設計する。
大きすぎる機能範囲は避け、リアルタイムデータ流の成立を優先する。

## 2 MVP範囲

### 2.1 対象機能

1. Binance WebSocketから少数の取引ペアを取得する。
2. 対象symbolはBTCUSDT、ETHUSDT、BNBUSDT、SOLUSDT、XRPUSDTを初期候補とする。
3. BinanceデータをTickerSnapshotへ変換する。
4. symbolごとに200msで最新値をスロットリングする。
5. Redisへ最新スナップショットをTTL付きで保存する。
6. Redis Pub/Subでapi内部の配信を分離する。
7. ブラウザ向けWebSocketでsubscribeとunsubscribeを扱う。
8. pingとpongで接続状態を維持する。
9. 切断時に購読状態とRedis購読を解放する。
10. Reactで価格カードとリアルタイム折線チャートを表示する。
11. PostgreSQLで利用可能な取引ペアを管理する。

### 2.2 対象外

1. ユーザー認証
2. watchlistsのサーバー保存
3. 全量相場データ保存
4. 複数取引所対応
5. 標準K線集計
6. Kubernetes運用
7. 大規模監視基盤

## 3 技術構成

1. Bun
2. React
3. TanStack Query
4. Zustand
5. Elysia
6. Redis
7. PostgreSQL
8. Drizzle
9. Zod
10. Biome
11. Lightweight Charts

## 4 開発スプリント

総見積もりは45時間とする。

### 4.1 Sprint1

見積もり。
15時間。

内容。

1. Bun Monorepoを初期化する。
2. packages sharedを作成する。
3. packages databaseを作成する。
4. packages redisを作成する。
5. Binance Gatewayの最小接続を作る。

### 4.2 Sprint2

見積もり。
15時間。

内容。

1. TickerSnapshot変換を作る。
2. 200msスロットリングを作る。
3. Redis保存とPub/Subを作る。
4. ConnectionManagerを作る。
5. WebSocket subscribeとunsubscribeを作る。
6. heartbeatとcleanupを作る。

### 4.3 Sprint3

見積もり。
15時間。

内容。

1. bootstrap APIを作る。
2. Reactフロントエンドを作る。
3. Zustand Storeを作る。
4. WebSocket Hookを作る。
5. 価格カードを作る。
6. 折線チャートを作る。
7. 断線復旧と異常系を確認する。

## 5 依存と制約

### 5.1 外部依存

1. Binance Public WebSocket
2. Redis
3. PostgreSQL
4. Docker実行環境

### 5.2 制約

1. 1GiBメモリ環境でも動作できる設計を意識する。
2. 高頻度tickを全量保存しない。
3. フロントエンドへ全tickを透過しない。
4. RedisスナップショットにはTTLを設定する。
5. WebSocket接続は必ず解放できるようにする。

## 6 主要リスク

1. Binance接続が切断される。
2. WebSocket接続が残り続ける。
3. Redis購読が解除されない。
4. フロントエンドが不要に再描画される。
5. チャートデータが増え続ける。
6. 文書間で通信契約がずれる。

## 7 次の作業

要求分析、設計文書、工程規約、具体設計を作成する。
設計レビューで用語と契約を統一した後、実装へ進む。
