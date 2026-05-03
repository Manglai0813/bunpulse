# BunPulse設計文書Part5

## 1 概要

この文書はBunPulseの工程規約と構文基準を定義する。
目的は実装判断を減らし、小さなMVPでも保守しやすい品質を保つことである。

## 2 ツールチェーン

1. パッケージ管理はBunに統一する。
2. Bunが生成するロックファイルだけを使用する。
3. npm、yarn、pnpmのロックファイルは混在させない。
4. 整形とLintはBiomeに統一する。
5. Biomeの実行コマンドは導入時のバージョンに合わせる。
6. 基本コマンドはbiome check --writeを想定する。

## 3 Monorepo規約

1. apps webとapps apiは互いに直接参照しない。
2. 共通型はpackages sharedへ置く。
3. Drizzle SchemaとDB接続はpackages databaseへ置く。
4. Redis接続とPub/Sub処理はpackages redisへ置く。
5. WebSocket通信契約はpackages sharedを単一の情報源とする。

## 4 命名規約

### 4.1 ファイル

1. ReactコンポーネントはPascalCaseとする。
2. Hookはuseで始めるcamelCaseとする。
3. バックエンドの通常ファイルはcamelCaseとする。
4. 型定義はtypes.tsまたはmodule.types.tsとする。

### 4.2 変数

1. 変数と関数はcamelCaseとする。
2. 真偽値はis、has、should、canで始める。
3. 定数はUPPER_SNAKE_CASEとする。
4. PostgreSQLの表と列はsnake_caseとする。
5. Drizzleの変数名はcamelCaseとする。

### 4.3 主要名称

統一する名称。

```text
TickerSnapshot
MarketSymbol
ClientCommand
ServerEvent
market_symbols
bunpulse:ticker:SYMBOL
bunpulse:channel:ticker:SYMBOL
bunpulse:channel:system
```

## 5 TypeScript規約

1. strictを有効にする。
2. noImplicitAnyを有効にする。
3. 業務コードでanyを使わない。
4. 第三者ライブラリ境界でanyが必要な場合は局所的に封じ込める。
5. 外部入力はunknownとして受け取る。
6. 外部入力はZodで検証する。
7. 通信契約はdiscriminated unionで表す。
8. Redisチャンネルはtemplate literal typeで表す。
9. 共有型はexport typeまたはexport interfaceで公開する。

## 6 バックエンド規約

1. HTTP handlerにSQLや複雑な業務処理を書かない。
2. handlerは入力検証とservice呼び出しを中心にする。
3. 予期できる業務エラーは標準エラー応答へ変換する。
4. 予期しない例外はグローバルerror handlerで記録する。
5. WebSocket状態はConnectionManagerへ閉じ込める。
6. globalThisへ接続状態を置かない。
7. ConnectionManagerはunsubscribeとcleanupClientを持つ。
8. Redis subscribeとunsubscribeは購読者数の変化で行う。

## 7 フロントエンド規約

1. 初期データはTanStack Queryで管理する。
2. 高頻度のリアルタイム状態はZustandで管理する。
3. Zustandでは必要な値だけをselectorで購読する。
4. tickers全体をコンポーネントで購読しない。
5. WebSocket受信イベントはZodで検証する。
6. updateTickerは完全なTickerSnapshotだけを受け取る。
7. subscribedSymbolsを保持し、再接続時に再送する。
8. チャート点数は上限を持つ。

## 8 Git規約

Conventional Commitsを使用する。

例。

```text
feat(api): Binance WebSocketを接続する
fix(web): 再接続後の購読復元を修正する
perf(api): Ticker配信をスロットリングする
refactor(shared): 通信契約を整理する
chore(repo): Biome設定を追加する
```

## 9 構文基準

1. ESMを使用する。
2. requireは使わない。
3. varは使わない。
4. asyncとawaitを使用して非同期処理を明確にする。
5. 通常のcallbackはarrow functionを優先する。
6. 型ガードや純粋な工具関数ではfunction宣言を許可する。
7. 実行時の私有性が必要な場合はprivate fieldを使う。
8. 通常の業務クラスではTypeScript privateも許可する。
9. 高頻度経路ではmap、filter、reduceの連鎖を避ける。
10. 高頻度経路では単純なforまたはfor ofを優先する。

## 10 コメント規約

コードコメントは日本語を基本にする。
クラスとコンポーネントは複数行コメントを使う。
メソッドは単行コメントを使う。
コメント内では括弧、コロン、角括弧、ハイフン、中間空白を避ける。

良い例。

```ts
/**
 * 接続状態を管理するクラス
 * 購読情報を保持する
 */
export class ConnectionManager {}
```

```ts
// 接続を登録する
const addClient = () => {};
```

避ける例。

```ts
// 接続 状態 を 管理 する
// 接続状態:購読情報
```

## 11 レビュー基準

1. 設計文書と実装が一致している。
2. MVP範囲を超えていない。
3. 外部入力がZodで検証されている。
4. WebSocket切断時に参照が解放されている。
5. Redis購読が不要になった時に解除されている。
6. Zustand selectorが使われている。
7. コメント規約に違反していない。
8. 無関係な変更が混ざっていない。
