# BunPulse

[English](./README.en.md)

BunPulse は Bun、React、WebSocket、Redis、PostgreSQL を使って構築したリアルタイム暗号資産ダッシュボードです。
学習用プロジェクトですが、単なるデモではなく、実運用を意識した構成、状態管理、障害時の縮退、テスト、ログ、UI 体験まで段階的に整えています。

![BunPulse dashboard Japanese](./apps/web/public/BUNPULSE_JP.png)

## 目的

BunPulse の主目的は、外部マーケットデータをバックエンドで受け取り、Redis を経由して WebSocket でフロントエンドへ配信する一連の流れを理解することです。

このプロジェクトでは以下を学習対象にしています。

- WebSocket の接続、購読、解除、再接続
- Binance Stream からのリアルタイム価格取得
- Redis Pub/Sub と最新スナップショット保存
- PostgreSQL による銘柄メタデータ管理
- React と TanStack Query と Zustand による状態分離
- Tailwind CSS による Neubrutalism UI
- i18n による日本語と英語の表示切り替え
- API、WebSocket、Redis、DB、フロントエンドのテスト

## 現在できること

- Binance から BTC、ETH、BNB、SOL、XRP のリアルタイム価格を取得できます。
- API は Redis に保存された最新スナップショットを bootstrap API として返します。
- WebSocket はクライアントごとの購読状態を管理し、購読銘柄だけを配信します。
- フロントエンドは価格カード、折れ線チャート、接続状態、基盤状態を表示します。
- データ未取得時、切断時、読み込み中は骨格表示とデフォルト画面で状態を明示します。
- 日本語と英語を UI 上で切り替えできます。
- `bun run dev:binance` で API、Web、Binance Gateway をまとめて起動できます。

## システム構成

```mermaid
flowchart LR
  Binance[Binance Stream] --> Gateway[Binance Gateway]
  Gateway --> Redis[(Redis)]
  API[Bun API] --> Redis
  API --> DB[(PostgreSQL)]
  Web[React Web] --> API
  API <--> WebSocket[WebSocket]
  WebSocket <--> Web
```

データの役割は明確に分けています。

- Binance はリアルタイム価格の入力元です。
- Redis は Pub/Sub と最新価格スナップショットを担当します。
- PostgreSQL は銘柄メタデータを担当します。
- API は HTTP と WebSocket の境界を担当します。
- Web は表示、購読操作、クライアント側状態を担当します。

## 技術スタック

| 領域 | 技術 |
| --- | --- |
| Runtime | Bun |
| API Framework | Elysia |
| Frontend | React、Vite、TanStack Query、Zustand |
| UI | Tailwind CSS、Neubrutalism |
| Realtime | WebSocket、Binance Stream |
| Cache and Pub/Sub | Redis |
| Redis Client | ioredis |
| Database | PostgreSQL、Drizzle ORM |
| Validation | Zod |
| Logging | Pino |
| Chart | lightweight-charts |
| Test | Bun test |
| Lint and Format | Biome |

## ディレクトリ構成

```text
apps/
  api/
    src/
      gateway/      Binance Stream 連携
      http/         HTTP route と response
      local/        ローカル検証用 ticker
      routing/      配信制御と throttle
      ws/           WebSocket runtime と handler
  web/
    src/
      api/          HTTP client
      components/   UI component
      hooks/        WebSocket hook
      i18n/         ja en message
      pages/        画面構成
      store/        market data と UI state
packages/
  database/         PostgreSQL schema と repository
  redis/            Redis client、publisher、snapshot
  shared/           schema、型、response、channel
tests/              API、Web、Redis、DB、shared のテスト
docs/               設計文書と実装記録
scripts/            開発用起動スクリプト
```

## 前提

- Bun
- PostgreSQL
- Redis
- インターネット接続

Binance のリアルタイムデータを使う場合は外部 WebSocket に接続します。
オフラインまたは外部接続を使わない検証では local ticker を使えます。

## 環境変数

`.env.example` をコピーして `.env` を作成してください。

```bash
cp .env.example .env
```

主な環境変数は以下です。

```bash
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse
REDIS_URL=redis://localhost:6379
BOOTSTRAP_REQUIRE_REDIS=false
API_PORT=3000
WEB_PORT=5173
WEB_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_URL=ws://localhost:3000/ws
```

## データベース

PostgreSQL の初期化手順は以下の文書にまとめています。

[docs/13_BunPulse PostgreSQL 初期化手順.md](./docs/13_BunPulse%20PostgreSQL%20初期化手順.md)

マイグレーションと seed は以下で実行します。

```bash
bun run --cwd packages/database generate
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse bun run --cwd packages/database migrate
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse bun run --cwd packages/database seed
```

## 起動

### Binance のリアルタイムデータで起動

```bash
bun run dev:binance
```

このコマンドは API、Web、Binance Gateway をまとめて起動します。
Redis と PostgreSQL は事前に起動しておく必要があります。

### ローカル ticker で起動

```bash
bun run dev:local
```

このモードは外部データソースを使わず、ローカル生成データを Redis に流します。
WebSocket の動作確認、UI の状態確認、障害時検証に使います。

### API と Web のみ起動

```bash
bun run dev
```

API と Web のみを起動します。
別プロセスでデータソースを起動したい場合に使います。

## 確認用エンドポイント

```text
GET /health
GET /ready
GET /api/v1/system/status
GET /api/v1/market/bootstrap
WS  /ws
```

`/api/v1/system/status` では WebSocket client 数、active symbol 数、DB と Redis の有効状態、データソース状態を確認できます。

## 品質確認

```bash
bun run typecheck
bun run check
bun run test
bun run --cwd apps/web build
```

現在のテスト対象は API、WebSocket、Binance parser、Redis publisher、DB repository、shared schema、フロントエンド hook、store、component、i18n、security static check です。

## UI

UI は Neubrutalism を基調にしています。
強い枠線、明確な shadow、太い typography、状態が分かる色分けを使い、学習用でも内部状態を読み取りやすい画面を目指しています。

## 設計文書

詳細設計と実装記録は `docs/` を参照してください。

- [開発プロセス](./docs/00_BunPulse%20開発プロセス.md)
- [プロジェクト計画書](./docs/01_BunPulse%20プロジェクト計画書.md)
- [要求分析](./docs/02_BunPulse%20要求分析.md)
- [UI 設計](./docs/14_BunPulse%20UI設計文書%20Neubrutalism%20Dashboard.md)
- [性能最適化記録](./docs/16_BunPulse%20性能最適化記録.md)

## 注意

このプロジェクトは学習目的です。
実資金の売買判断、投資助言、取引実行には使用しないでください。
Binance Stream の仕様、制限、利用条件は変更される可能性があります。
