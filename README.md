# BunPulse

BunPulse は WebSocket 学習用のリアルタイム暗号資産ダッシュボードです。

現在のローカル構成では以下の流れでデータを配信します。

`localTickerGenerator -> Redis -> API WebSocket -> Web`

## 前提

- Bun
- Docker
- Redis が `localhost:6379` で利用可能

## 環境変数

`.env.example` を参照してください。

ローカル検証で最低限必要な値は以下です。

```bash
REDIS_URL=redis://127.0.0.1:6379
BOOTSTRAP_REQUIRE_REDIS=false
WEB_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:3000
```

## 起動手順

### 1 Redis を起動

```bash
docker run --name bunpulse-redis -p 6379:6379 redis:7.2-alpine
```

既存コンテナを使う場合はこの手順を省略できます。

### 2 API を起動

```bash
WEB_ORIGIN=http://localhost:5173 REDIS_URL=redis://127.0.0.1:6379 bun run dev:api
```

### 3 ローカルティッカーを起動

```bash
REDIS_URL=redis://127.0.0.1:6379 bun run --cwd apps/api dev:local-ticker
```

### 4 Web を起動

```bash
VITE_API_BASE_URL=http://localhost:3000 bun run dev:web
```

## 確認項目

ブラウザで以下を確認できます。

1. 初期価格カードが表示される
2. ConnectionBadge が `open` になる
3. 購読ボタンを切り替えできる
4. アクティブ銘柄の折れ線チャートが更新される

## 品質確認

```bash
bun run check
bun run typecheck
bun test tests
```
