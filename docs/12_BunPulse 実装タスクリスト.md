# BunPulse実装タスクリスト

## 1 目的

この文書はBunPulseの実装順序と完了条件を管理する。
設計レビュー後の実装入口として使用する。
実装中に範囲が広がらないよう、MVP対象だけを扱う。

## 2 実装方針

1. sharedから実装する。
2. 型とZodスキーマを先に固定する。
3. 外部入力は必ずunknownから検証する。
4. Redisチャンネル名はshared関数で生成する。
5. ConnectionManagerはRedis実装へ直接依存しない。
6. フロントエンドはServerEventを検証してから状態更新する。
7. 各段階で最小確認を行う。

## 3 Phase1リポジトリ基盤

### 3.1 Monorepo

作業。

1. package.jsonを作成する。
2. Bun workspaceを設定する。
3. apps webを作成する。
4. apps apiを作成する。
5. packages sharedを作成する。
6. packages databaseを作成する。
7. packages redisを作成する。

完了条件。

1. bun installが成功する。
2. workspace参照が解決できる。
3. TypeScript設定が共有できる。

### 3.2 工具設定

作業。

1. Biomeを設定する。
2. tsconfigを設定する。
3. .env.exampleを作成する。
4. .gitignoreを作成する。

完了条件。

1. Biome checkが実行できる。
2. TypeScript strictが有効である。
3. 実体.envがGit対象外である。

## 4 Phase2 shared

作業。

1. MarketSymbol型を定義する。
2. TickerSnapshot型を定義する。
3. ClientCommand型を定義する。
4. ServerEvent型を定義する。
5. ErrorCode型を定義する。
6. marketSymbolSchemaを定義する。
7. tickerSnapshotSchemaを定義する。
8. clientCommandSchemaを定義する。
9. serverEventSchemaを定義する。
10. Redisキー生成関数を定義する。
11. Redisチャンネル生成関数を定義する。

完了条件。

1. symbolは大文字英数字だけを許可する。
2. changePercentは表示記号を含めない。
3. subscribeはsymbolだけを受け取る。
4. topicという外部契約が存在しない。
5. bunpulse名前空間が使われている。

## 5 Phase3 database

作業。

1. Drizzleを設定する。
2. market_symbols Schemaを作成する。
3. DB clientを作成する。
4. 初期データ投入方法を作る。

完了条件。

1. market_symbolsだけがMVP対象である。
2. isActiveはNULL不可である。
3. updatedAtは更新時に明示更新する方針がある。
4. watchlistsを作成しない。

## 6 Phase4 redis

作業。

1. Redis clientを作成する。
2. publisherを作成する。
3. subscriberを作成する。
4. snapshot保存関数を作成する。
5. snapshot取得関数を作成する。

完了条件。

1. bunpulse:ticker:SYMBOLへ保存できる。
2. TTL60秒を設定できる。
3. bunpulse:channel:ticker:SYMBOLへpublishできる。
4. bunpulse:channel:systemへpublishできる。
5. subscribeとunsubscribeが実行できる。

## 7 Phase5 api基盤

作業。

1. Elysia appを作成する。
2. health endpointを作成する。
3. 環境変数読み込みを作成する。
4. グローバルerror handlerを作成する。

完了条件。

1. apiが起動する。
2. health endpointが応答する。
3. 未処理例外が記録される。

## 8 Phase6 Gateway

作業。

1. localTickerGeneratorを開発補助として作る。
2. Binance WebSocket接続を作る。
3. BinanceTickerSchemaを作る。
4. parseBinanceTickerを作る。
5. 再接続処理を作る。
6. source_statusを発行する。

完了条件。

1. localTickerGeneratorは本番機能として扱わない。
2. localTickerGeneratorはRedis連携確認だけに使う。
3. raw JSONをunknownとして扱う。
4. Zod検証に失敗したデータは破棄する。
5. TickerSnapshotへ変換できる。
6. Binance切断時にdownを発行する。
7. Binance復旧時にupを発行する。

## 9 Phase7 Routing

作業。

1. symbolごとの最新snapshotを保持する。
2. 200msごとのflushを作る。
3. Redis snapshot保存を呼び出す。
4. Redis publishを呼び出す。

完了条件。

1. 中間tickを捨てる。
2. 最新snapshotだけを発行する。
3. Redis失敗でプロセスを落とさない。

## 10 Phase8 ConnectionManager

作業。

1. addClientを作る。
2. touchClientを作る。
3. subscribeを作る。
4. unsubscribeを作る。
5. cleanupClientを作る。
6. cleanupStaleClientsを作る。
7. broadcastを作る。
8. send失敗時のcleanupを作る。

完了条件。

1. 接続ごとの購読一覧を管理できる。
2. symbolごとの購読者一覧を管理できる。
3. 最初の購読者でRedis subscribeできる。
4. 最後の購読者でRedis unsubscribeできる。
5. 90秒timeoutで接続を閉じられる。

## 11 Phase9 api通信

作業。

1. bootstrap APIを作る。
2. WebSocket endpointを作る。
3. ClientCommandを検証する。
4. subscribedを返す。
5. unsubscribedを返す。
6. pongを返す。
7. errorを返す。
8. 最大購読数10を適用する。

完了条件。

1. bootstrap APIがsymbolsとsnapshotsを返す。
2. 不正JSONでapiが落ちない。
3. 不正symbolは拒否される。
4. pingにpongを返す。

## 12 Phase10 web基盤

作業。

1. React appを作成する。
2. TanStack Queryを設定する。
3. Zustand Storeを作成する。
4. bootstrap取得を作る。

完了条件。

1. 初期symbol一覧を表示できる。
2. snapshotsを初期状態へ反映できる。
3. wsStatusを表示できる。

## 13 Phase11 WebSocket Hook

作業。

1. useMarketSocketを作る。
2. 接続状態を更新する。
3. 30秒pingを送る。
4. oncloseで再接続する。
5. 指数退避とjitterを実装する。
6. subscribedSymbolsを再送する。
7. ServerEventをZodで検証する。

完了条件。

1. 再接続後に購読復元できる。
2. onerrorで重複再接続を開始しない。
3. 不正イベントでUIが壊れない。

## 14 Phase12 UI

作業。

1. ConnectionBadgeを作る。
2. SymbolSidebarを作る。
3. PriceGridを作る。
4. PriceCardを作る。
5. ChartPanelを作る。

完了条件。

1. PriceCardはstate.tickers[symbol]だけを購読する。
2. changePercent表示はUIで記号を付ける。
3. 無データ時もレイアウトが崩れない。
4. ChartPanelは点数上限を持つ。

## 15 Phase13 結合確認

作業。

1. RedisとPostgreSQLを起動する。
2. apiを起動する。
3. webを起動する。
4. Binanceからデータを受ける。
5. webで価格更新を確認する。
6. subscribeとunsubscribeを確認する。
7. 再接続を確認する。

完了条件。

1. データ取得から表示まで流れる。
2. 切断後に復旧する。
3. 不正入力で落ちない。
4. Redis購読が不要時に解除される。

## 16 実装対象外

今回作らないもの。

1. ユーザー認証
2. watchlists
3. 全量相場データ保存
4. 標準K線集計
5. 複数取引所
6. Kubernetes
7. 大規模監視基盤

## 17 記録項目

各Phaseで記録する。

1. 開始時刻
2. 終了時刻
3. 実績時間
4. 変更ファイル
5. 発生した問題
6. 設計から変えた点
7. 残課題
