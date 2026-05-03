# BunPulse

[日本語](./README.md)

BunPulse is a real-time cryptocurrency dashboard built with Bun, React, WebSocket, Redis, and PostgreSQL.
It is a learning project, but it is structured like a production-oriented system with clear runtime boundaries, failure handling, testing, logging, and UI state design.

![BunPulse dashboard English](./apps/web/public/BUNPULSE_EN.png)

## Purpose

The main goal of BunPulse is to understand the full realtime data flow from an external market stream to a backend service, Redis, WebSocket, and finally a browser UI.

This project focuses on the following topics.

- WebSocket connection, subscription, unsubscription, and reconnection
- Realtime price ingestion from Binance Stream
- Redis Pub/Sub and latest snapshot storage
- PostgreSQL-based symbol metadata management
- State separation with React, TanStack Query, and Zustand
- Neubrutalism UI built with Tailwind CSS
- Japanese and English UI switching
- Tests for API, WebSocket, Redis, database, shared contracts, and frontend behavior

## Features

- Fetches realtime prices for BTC, ETH, BNB, SOL, and XRP from Binance.
- Exposes latest Redis snapshots through the bootstrap API.
- Manages client-level WebSocket subscriptions and streams only subscribed symbols.
- Displays price cards, a line chart, connection status, and infrastructure status.
- Provides skeleton and default screens for loading, empty, and disconnected states.
- Supports Japanese and English in the UI.
- Starts API, Web, and Binance Gateway together with `bun run dev:binance`.

## Architecture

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

Responsibilities are intentionally separated.

- Binance provides realtime market input.
- Redis handles Pub/Sub and latest price snapshots.
- PostgreSQL stores symbol metadata.
- The API owns HTTP and WebSocket boundaries.
- The Web app owns presentation, subscription actions, and client-side state.

## Tech Stack

| Area | Technology |
| --- | --- |
| Runtime | Bun |
| API Framework | Elysia |
| Frontend | React, Vite, TanStack Query, Zustand |
| UI | Tailwind CSS, Neubrutalism |
| Realtime | WebSocket, Binance Stream |
| Cache and Pub/Sub | Redis |
| Redis Client | ioredis |
| Database | PostgreSQL, Drizzle ORM |
| Validation | Zod |
| Logging | Pino |
| Chart | lightweight-charts |
| Test | Bun test |
| Lint and Format | Biome |

## Project Structure

```text
apps/
  api/
    src/
      gateway/      Binance Stream integration
      http/         HTTP routes and responses
      local/        Local ticker for development
      routing/      Stream routing and throttling
      ws/           WebSocket runtime and handlers
  web/
    src/
      api/          HTTP clients
      components/   UI components
      hooks/        WebSocket hook
      i18n/         ja en messages
      pages/        Page composition
      store/        Market data and UI state
packages/
  database/         PostgreSQL schema and repository
  redis/            Redis client, publisher, and snapshot helpers
  shared/           Schemas, types, responses, and channels
tests/              Tests for API, Web, Redis, database, and shared contracts
docs/               Design documents and implementation records
scripts/            Development scripts
```

## Requirements

- Bun
- PostgreSQL
- Redis
- Internet connection

Binance realtime mode connects to an external WebSocket endpoint.
For offline or controlled verification, use the local ticker mode.

## Environment Variables

Copy `.env.example` to `.env`.

```bash
cp .env.example .env
```

Main variables are listed below.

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

## Database

PostgreSQL initialization is documented here.

[docs/13_BunPulse PostgreSQL 初期化手順.md](./docs/13_BunPulse%20PostgreSQL%20初期化手順.md)

Run migration and seed with the following commands.

```bash
bun run --cwd packages/database generate
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse bun run --cwd packages/database migrate
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse bun run --cwd packages/database seed
```

## Development

### Start with Binance realtime data

```bash
bun run dev:binance
```

This command starts API, Web, and Binance Gateway together.
Redis and PostgreSQL must be running beforehand.

### Start with local ticker data

```bash
bun run dev:local
```

This mode does not use the external market source.
It generates local ticker data and publishes it to Redis for WebSocket, UI state, and failure-mode verification.

### Start API and Web only

```bash
bun run dev
```

Use this mode when you want to run the data source separately.

## Useful Endpoints

```text
GET /health
GET /ready
GET /api/v1/system/status
GET /api/v1/market/bootstrap
WS  /ws
```

`/api/v1/system/status` exposes WebSocket client count, active symbol count, DB and Redis availability, and source status without leaking sensitive configuration.

## Quality Checks

```bash
bun run typecheck
bun run check
bun run test
bun run --cwd apps/web build
```

The test suite covers API routes, WebSocket handlers, Binance parsing, Redis publishing, database repository logic, shared schemas, frontend hooks, stores, components, i18n, and static security checks.

## UI

The UI follows a Neubrutalism direction.
It uses strong borders, clear shadows, heavy typography, and explicit state colors so that system behavior remains visible while learning.

## Design Documents

See `docs/` for detailed design and implementation records.

- [Development Process](./docs/00_BunPulse%20開発プロセス.md)
- [Project Plan](./docs/01_BunPulse%20プロジェクト計画書.md)
- [Requirements Analysis](./docs/02_BunPulse%20要求分析.md)
- [UI Design](./docs/14_BunPulse%20UI設計文書%20Neubrutalism%20Dashboard.md)
- [Performance Optimization Record](./docs/16_BunPulse%20性能最適化記録.md)

## Notice

This project is for learning purposes.
Do not use it for real-money trading decisions, investment advice, or trade execution.
Binance Stream specifications, limits, and terms may change over time.
