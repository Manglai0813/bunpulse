# BunPulse PostgreSQL初期化手順

## 1 目的

この文書はローカル開発用PostgreSQLを初期化する手順を定義する。
対象はデータベース作成、ユーザー作成、権限付与、テーブル作成、初期データ投入である。

現在のDB責務はsymbol metadataの管理だけである。
高頻度tickやリアルタイム価格履歴はPostgreSQLへ保存しない。

## 2 前提

PostgreSQLがローカルで起動していること。
管理者ユーザーでpsqlへ接続できること。

この文書では次の値を使う。

```text
database bunpulse
user bunpulse
password bunpulse@2026
url password bunpulse%402026
host localhost
port 5432
```

本番や共有環境ではpasswordを必ず変更する。

## 3 管理者で接続する

```bash
sudo -u postgres psql
```

DockerでPostgreSQLを起動している場合は次のように接続する。

```bash
docker exec -it bunpulse-postgres psql -U postgres
```

## 4 ユーザーとデータベースを作成する

```sql
CREATE ROLE bunpulse WITH LOGIN PASSWORD 'bunpulse@2026';
CREATE DATABASE bunpulse OWNER bunpulse ENCODING 'UTF8';
GRANT ALL PRIVILEGES ON DATABASE bunpulse TO bunpulse;
```

作成済みの場合は重複エラーになる。
その場合は既存状態を確認してから次へ進む。

```sql
\du
\l
```

## 5 接続URLを設定する

プロジェクトで使う接続URLは次の形式である。

```bash
export DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse
```

APIをDB接続ありで起動する場合も同じ値を使う。

```bash
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse REDIS_URL=redis://127.0.0.1:6379 bun run dev:api
```

## 6 Drizzleでテーブルを作成する

推奨手順はDrizzle migrationを使うことである。
schemaの定義元はpackages/database/src/schema.tsである。

```bash
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse bun run --cwd packages/database generate
```

```bash
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse bun run --cwd packages/database migrate
```

初期データを投入する。

```bash
DATABASE_URL=postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse bun run --cwd packages/database seed
```

## 7 手動SQLでテーブルを作成する場合

Drizzle migrationを使わずに学習目的で手動作成する場合のSQLである。
通常開発では第6章の手順を優先する。

```bash
psql postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse
```

```sql
CREATE TABLE IF NOT EXISTS market_symbols (
  id SERIAL PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL UNIQUE,
  display_name VARCHAR(80) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT now(),
  updated_at TIMESTAMP NOT NULL DEFAULT now()
);
```

初期データを投入する。

```sql
INSERT INTO market_symbols (symbol, display_name, is_active)
VALUES
  ('BTCUSDT', 'Bitcoin', true),
  ('ETHUSDT', 'Ethereum', true),
  ('BNBUSDT', 'BNB', true),
  ('SOLUSDT', 'Solana', true),
  ('XRPUSDT', 'XRP', true)
ON CONFLICT (symbol) DO UPDATE
SET
  display_name = EXCLUDED.display_name,
  is_active = EXCLUDED.is_active,
  updated_at = now();
```

## 8 確認コマンド

接続確認。

```bash
psql postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse -c "SELECT current_database(), current_user;"
```

テーブル確認。

```bash
psql postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse -c "\dt"
```

初期データ確認。

```bash
psql postgres://bunpulse:bunpulse%402026@localhost:5432/bunpulse -c "SELECT symbol, display_name, is_active FROM market_symbols ORDER BY symbol;"
```

APIのbootstrap確認。

```bash
curl http://localhost:3000/api/v1/market/bootstrap
```

## 9 開発用の削除手順

ローカル開発環境を作り直す場合だけ実行する。
共有環境や本番環境では実行しない。

```sql
DROP DATABASE IF EXISTS bunpulse;
DROP ROLE IF EXISTS bunpulse;
```

接続中のセッションがある場合はDROP DATABASEが失敗する。
APIやpsql接続を停止してから再実行する。

## 10 現時点で作成しないもの

tick履歴テーブルは作成しない。
約定履歴テーブルは作成しない。
watchlistテーブルは作成しない。
ユーザーテーブルは作成しない。

これらは認証、保存期間、集計粒度、データ量の設計が必要なため後続タスクとする。

## 11 開発起動

DBとRedisが起動済みで、migrationとseedが完了している場合は次のコマンドで開発環境を起動する。

```bash
bun run dev:local
```

このコマンドはAPI、Web、開発用ticker generatorをまとめて起動する。
停止時はCtrl Cで子プロセスもまとめて停止する。

APIとWebだけを起動する場合は次を使う。

```bash
bun run dev
```

Binanceの実データを使う場合は次を使う。

```bash
bun run dev:binance
```

dev:binanceはAPI、Web、Binance ticker streamをまとめて起動する。
Binanceから受け取ったminiTickerをRedisへ保存し、既存のWebSocket配信経路へ流す。
外部ネットワークへ接続するため、ネットワーク制限がある環境では失敗する。

dev:localとdev:binanceは同時に起動しない。
両方ともRedisのticker snapshotを書き込むため、同時起動すると価格データが競合する。
実行時にはticker source lockで二重起動を拒否する。

状態確認。

```bash
curl http://localhost:3000/health
curl http://localhost:3000/ready
curl http://localhost:3000/api/v1/system/status
```
