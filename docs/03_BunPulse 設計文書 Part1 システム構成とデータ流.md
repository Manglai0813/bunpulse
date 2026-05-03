# BunPulse設計文書Part1

## 1 概要

この文書はBunPulseの物理構成と主要データ流を定義する。
Monorepoを採用し、アプリケーションと共有パッケージを分離する。
共有契約はpackages/sharedに集約し、フロントエンドとバックエンドの通信形式を単一の情報源として管理する。

## 2 Monorepo構成

```text
bunpulse
  package.json
  bun.lock
  biome.json
  .env.example

  apps
    web
      src
        components
        hooks
        store
        pages
      package.json
      vite.config.ts

    api
      src
        gateway
        routing
        ws
        http
        index.ts
      package.json

  packages
    shared
      src
        types.ts
        schemas.ts
        channels.ts
      package.json

    database
      src
        schema.ts
        client.ts
        index.ts
      drizzle.config.ts
      package.json

    redis
      src
        client.ts
        publisher.ts
        subscriber.ts
      package.json
```

補足。
Bunのロックファイル名は実際のBunバージョンが生成する形式に従う。
実体の.envはGitへ含めず、共有用に.env.exampleを配置する。

## 3 パッケージ責務

### 3.1 apps web

React、TanStack Query、Zustand、Lightweight Chartsを使用する。
初期データ取得、WebSocket接続、価格カード、折線チャートを担当する。
WebSocketイベントはpackages/sharedのZodスキーマで検証してから状態へ反映する。

### 3.2 apps api

BunとElysiaを使用する。
Binance接続、データ変換、スロットリング、HTTP API、WebSocket API、ConnectionManagerを担当する。

### 3.3 packages shared

フロントエンドとバックエンドで共有する型、Zodスキーマ、Redisチャンネル生成関数を提供する。
TickerSnapshot、ClientCommand、ServerEvent、MarketSymbolをここで定義する。

### 3.4 packages database

Drizzle Schemaとデータベース接続を提供する。
MVPではmarket_symbolsだけを管理する。

### 3.5 packages redis

Redis接続、publish、subscribeを提供する。
ConnectionManagerの状態管理とは分離する。

## 4 データ流

### 4.1 取得

apiのgatewayがBinance WebSocketへ接続する。
受信したJSONはunknownとして扱い、BinanceTickerSchemaで検証する。
検証後にTickerSnapshotへ変換する。

### 4.2 スロットリング

routing層はsymbolごとに最新TickerSnapshotを保持する。
200msごとに各symbolの最新値だけをRedisへ発行する。
途中のtickは保持せず、最新状態を優先する。

### 4.3 Redis発行

最新スナップショットは次のキーへ保存する。

```text
bunpulse:ticker:BTCUSDT
```

TTLは60秒とする。

リアルタイム配信用チャンネルは次の形式とする。

```text
bunpulse:channel:ticker:BTCUSDT
```

システムイベント用チャンネルは次の形式とする。

```text
bunpulse:channel:system
```

### 4.4 WebSocket分配

クライアントはsymbolを指定してsubscribeする。
apiはsymbolを検証し、内部でRedisチャンネル名へ変換する。
同一apiプロセス内で対象symbolの購読者がゼロから一へ変化した時だけRedis subscribeを実行する。
購読者がゼロになった時はRedis unsubscribeを実行する。

### 4.5 表示

webはbootstrap APIでmarket_symbolsと最新スナップショットを取得する。
WebSocket接続後、subscribedSymbolsに基づいてsubscribeを送る。
ticker_updateを受け取った後、Zodで検証し、Zustandへ保存する。
PriceCardは対象symbolだけをselectorで購読する。

## 5 MVP対象外

1. ユーザー認証
2. watchlistsのサーバー保存
3. 複数取引所対応
4. 全量相場データ保存
5. 標準K線集計
6. Kubernetes運用
7. 大規模監視基盤

## 6 後続文書

Part2ではRedis、PostgreSQL、フロントエンド状態、バックエンド状態を定義する。
Part3では通信契約と制御流を定義する。
Part4では高可用性と容錯を定義する。
Part5では工程規約を定義する。
