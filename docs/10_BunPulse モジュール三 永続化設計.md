# BunPulse設計文書モジュール三

## 1 概要

この文書はMVPの永続化構造を定義する。
PostgreSQLは利用可能な取引ペアを管理する。
高頻度相場データはPostgreSQLへ保存しない。
watchlistsはMVPでは作成せず、後続拡張として扱う。

## 2 PostgreSQL

MVPで作成するテーブルはmarket_symbolsだけとする。

目的。

1. 取引ペアの許可一覧を管理する。
2. フロントエンド初期表示のsymbol一覧を提供する。
3. WebSocket subscribe時の許可判定に使う。

## 3 Drizzle Schema

```ts
import {
  boolean,
  pgTable,
  serial,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const marketSymbols = pgTable("market_symbols", {
  id: serial("id").primaryKey(),
  symbol: varchar("symbol", { length: 20 }).notNull().unique(),
  displayName: varchar("display_name", { length: 80 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
```

## 4 制約

1. symbolは一意とする。
2. symbolはsharedのZodスキーマで大文字英数字に制限する。
3. isActiveはNULL不可とする。
4. updatedAtは更新処理で明示的に更新する。
5. DB行型をそのままフロントエンド公開型にしない。

## 5 APIで使う公開型

DB型はapi内部で使用する。
webへ返す型はpackages/sharedのDTOとして定義する。

```ts
export type MarketSymbolItem = {
  symbol: MarketSymbol;
  displayName: string;
};
```

bootstrap APIはMarketSymbolItemとTickerSnapshotを返す。

## 6 Redis

Redisは永続DBではなく短命な状態層として扱う。

最新スナップショット。

```text
bunpulse:ticker:BTCUSDT
```

TTL。

```text
60秒
```

Pub/Sub。

```text
bunpulse:channel:ticker:BTCUSDT
```

システムイベント。

```text
bunpulse:channel:system
```

## 7 watchlists

watchlistsはMVPでは作成しない。
理由。

1. ユーザー認証がない。
2. userIdの信頼性を保証できない。
3. APIの増加により範囲が広がる。
4. 今回の主目的はリアルタイムデータ流である。

後続で認証を導入する時に再設計する。

## 8 初期データ

開発初期ではmarket_symbolsへ少数のデータを登録する。

例。

```text
BTCUSDT Bitcoin
ETHUSDT Ethereum
BNBUSDT BNB
SOLUSDT Solana
XRPUSDT XRP
```

## 9 完了条件

1. market_symbolsがDrizzleで定義されている。
2. isActiveがNULL不可である。
3. symbolの形式検証がsharedに存在する。
4. bootstrap APIがmarket_symbolsを参照できる。
5. RedisスナップショットがTTL付きで保存される。
6. watchlistsがMVP実装対象外として明記されている。

## 10 現時点の責務境界

現時点のPostgreSQLはsymbol metadataだけを扱う。
高頻度tickやリアルタイム価格履歴は保存しない。

DB接続がある場合はmarket_symbolsを購読許可判定とbootstrap表示一覧に使う。
DB接続がない場合は開発用のlocal symbolsを同じ用途に使う。

Redisは最新snapshotとPubSub配信だけを扱う。
Redisの値は短命な実行状態であり、長期保存や監査用途には使わない。

後続で検討する永続化対象はsource configと低頻度集計値に限定する。
リアルタイムtickをそのままDBへ保存する設計は現段階では採用しない。
