# BunPulse UI設計文書 Neubrutalism Dashboard

## 1 目的

この文書はBunPulseの画面デザイン方針を定義する。
目的は他のAIやデザインツールへ渡して、画面プレビュー、モックアップ、HTML、CSS、Reactコンポーネント案を生成できる粒度で視覚仕様を共有することである。

BunPulseはリアルタイム暗号資産データを学習するためのWebSocketプロジェクトである。
画面は単なる価格表ではなく、Binanceから取得したリアルタイムデータがAPI、Redis、WebSocket、Frontendへ流れることを視覚的に理解できるダッシュボードとする。

## 2 デザイン方向

UIスタイルはNeubrutalismを採用する。
Neubrutalismはコンポーネント名ではなく、画面全体に適用する視覚言語である。

主な特徴。

1. 太い黒枠
2. ぼかしなしの硬い影
3. 角丸を弱くする
4. 高コントラストの平面色
5. 大きく強いタイポグラフィ
6. 構造が見えるグリッド
7. 装飾より情報の明確さを優先する

BunPulseではNeubrutalismを過度に騒がしく使わない。
価格、変化率、接続状態、チャートを読みやすく保つ。
強い視覚表現はカード、状態タイル、ボタン、ページ見出しに使い、チャート本体は視認性を優先する。

## 3 プロダクト印象

目指す印象。

1. リアルタイム
2. 技術的
3. 学習可能
4. 少し大胆
5. 暗号資産らしい緊張感
6. ただし取引所のように複雑すぎない

避ける印象。

1. 普通のSaaS管理画面
2. ぼんやりしたグラス風UI
3. 過度な金融端末風の情報過密
4. すべての要素が同じ強さで主張する画面
5. 色だけで状態を伝える画面

## 4 画面構成

基本レイアウト。

```text
┌──────────────────────────────────────────────┐
│ Header                                       │
│ BunPulse                                     │
│ Realtime Crypto Stream Dashboard             │
│ Connection Badge                             │
├──────────────────────────────────────────────┤
│ System Strip                                 │
│ Binance Redis API WS Frontend                │
├──────────────────────────────────────────────┤
│ Price Cards                                  │
│ BTC ETH BNB SOL XRP                          │
├──────────────────────────────────────────────┤
│ Main Chart Panel                             │
│ Active Symbol Chart                          │
├──────────────────────────────────────────────┤
│ Runtime Details                              │
│ selected symbol subscription count clients   │
└──────────────────────────────────────────────┘
```

優先順位。

1. 現在価格
2. 選択中の銘柄チャート
3. データ源と接続状態
4. 購読状態
5. 補助的な実行状態

## 5 情報設計

### 5.1 Header

表示内容。

1. BunPulse
2. リアルタイム暗号資産ダッシュボード
3. WebSocket学習プロジェクトであることがわかる短い説明
4. 接続バッジ

推奨文言。

```text
BunPulse
REALTIME CRYPTO STREAM
Binanceから届く価格変化をWebSocketで可視化する
```

接続バッジ。

```text
接続中
接続済み
再接続中
接続異常
切断
```

### 5.2 System Strip

リアルタイムデータの流れを一列で表示する。
学習目的を強調する重要エリアである。

表示例。

```text
BINANCE UP -> REDIS UP -> API UP -> WS 5 ACTIVE -> FRONTEND LIVE
```

各ノードは独立した小さいカードにする。
カードは太い黒枠、硬い影、状態色を持つ。

状態別文言。

```text
Binance 接続中
Binance 待機中
Redis 正常
Redis 確認中
API 稼働中
WS 購読中
Frontend 表示中
```

### 5.3 Price Cards

対象銘柄。

```text
BTCUSDT Bitcoin
ETHUSDT Ethereum
BNBUSDT BNB
SOLUSDT Solana
XRPUSDT XRP
```

各カード表示内容。

1. symbol
2. displayName
3. current price
4. changePercent
5. subscribed state
6. last update feeling

カードの役割。

1. 価格を素早く比較する
2. クリックでチャート対象を切り替える
3. 購読と購読解除を操作する

選択中カード。

```text
黒枠を太くする
背景を黄色または青にする
影を大きくする
ACTIVEラベルを表示する
```

未購読カード。

```text
彩度を落とす
斜線または淡い背景
購読停止中を表示する
```

### 5.4 Chart Panel

チャートは主役だが、装飾しすぎない。
外枠はNeubrutalismにする。
チャート内部は読みやすさを優先する。

表示内容。

1. active symbol
2. chart status
3. sampled line chart
4. latest price
5. chart sample interval

推奨文言。

```text
BTCUSDT LIVE LINE
1秒ごとにチャートへ反映
価格カードはリアルタイム更新
```

空状態。

```text
データ待機中
購読中の価格更新を待っています
```

未購読状態。

```text
購読停止中
再購読するとチャート更新を再開します
```

### 5.5 Runtime Details

現在の実行状態を確認する補助エリア。
価格より目立たせない。

表示項目。

```text
選択銘柄
購読数
現在状態
データ源
基盤状態
WS利用状況
```

現在の実装に合わせた例。

```text
選択銘柄 BTCUSDT
購読数 5/5 symbols
現在状態 配信中
データ源 Binance 接続中
基盤状態 DB Redis 正常
WS利用状況 1 clients 5 active
```

## 6 カラーパレット

基本色。

```text
Ink #111111
Paper #FFF8E8
Panel #FFFFFF
Yellow #FFD23F
Blue #74B9FF
Green #88D498
Red #FF6B6B
Orange #FFA552
Lavender #B8A9FA
Muted #6B665C
```

使い分け。

```text
背景 Paper
文字 Ink
枠線 Ink
通常カード Panel
選択中 Yellow
情報 Blue
成功 Green
異常 Red
注意 Orange
補助 Lavender
```

暗号資産の上昇下降表示。

```text
上昇 Green
下降 Red
変化なし Muted
```

注意。

色だけで状態を伝えない。
必ず文言やラベルも併用する。

## 7 タイポグラフィ

推奨フォント。

```text
Display Syne
Heading Space Grotesk
Body DM Sans
Mono Space Mono
```

代替フォント。

```text
Display Archivo Black
Heading Plus Jakarta Sans
Body Inter
Mono JetBrains Mono
```

使用方針。

1. HeaderはDisplayを使う
2. カードタイトルはHeadingを使う
3. 通常説明文はBodyを使う
4. symbol、price、status tokenはMonoを使う

文字サイズ目安。

```text
Page title 48pxから72px
Section title 24pxから32px
Card symbol 18pxから24px
Price 28pxから44px
Body 14pxから16px
Meta 12pxから14px
```

## 8 形状と影

CSSトークン例。

```css
:root {
  --bp-border: 3px solid #111111;
  --bp-shadow-sm: 3px 3px 0 0 #111111;
  --bp-shadow-md: 5px 5px 0 0 #111111;
  --bp-shadow-lg: 8px 8px 0 0 #111111;
  --bp-radius: 4px;
}
```

角丸。

```text
基本 4px
ボタン 4px
カード 6px以下
完全な丸角は原則使わない
```

影。

```text
小さい状態チップ 3px 3px
価格カード 5px 5px
メインチャート 8px 8px
hover時 影を少し強くする
active時 影を消して位置をずらす
```

## 9 コンポーネント仕様

### 9.1 Button

見た目。

```text
太い黒枠
硬い影
背景は白またはアクセント色
太字
押下時にtranslateする
```

状態。

```text
default 白背景
primary 黄色背景
danger 赤背景
disabled 灰色背景
```

### 9.2 Badge

見た目。

```text
小さい矩形
黒枠
背景色で状態を表現
文字はMono
```

状態例。

```text
OPEN
LIVE
WAIT
ERROR
SYNC
```

### 9.3 Status Tile

見た目。

```text
白背景
黒枠
硬い小影
ラベルは小さく
値は太く
```

### 9.4 Price Card

見た目。

```text
カード全体をクリック可能に見せる
symbolはMonoで強く
priceは大きく
changePercentは色と符号を明確にする
```

カード内構成。

```text
上段 symbol displayName
中段 price
下段 changePercent subscription button
```

### 9.5 Chart Panel

見た目。

```text
大きい白パネル
太い黒枠
大きい硬い影
内部は薄いグリッド
```

チャート色。

```text
Line Blue
Positive Green
Negative Red
Grid #E8DFC9
Axis Ink
```

## 10 レスポンシブ

Desktop。

```text
価格カード 5列または自動折返し
チャートは横幅いっぱい
System Stripは横並び
```

Tablet。

```text
価格カード 2列から3列
System Stripは折返し
```

Mobile。

```text
価格カード 1列
Headerは縦積み
チャート高さを280px程度に抑える
System Stripは横スクロールまたは2列
```

## 11 モーション

動きは少なく、意味があるものだけ使う。

推奨。

```text
ページ表示時にカードを少し遅延して表示
価格更新時に数字背景を短く点滅
ボタン押下時に影が消えて押し込まれる
接続状態変更時にBadgeが一度だけ強調される
```

避ける。

```text
常時揺れる要素
過度なグロー
チャートを妨げる派手な演出
価格更新ごとの大きなアニメーション
```

## 12 アクセシビリティ

必須条件。

1. 本文テキストは十分なコントラストを持つ
2. 色だけで上昇下降や接続状態を表現しない
3. ボタンはfocus-visibleを持つ
4. クリック可能領域は十分なサイズにする
5. チャートだけに情報を閉じ込めない
6. reduced motion設定を尊重する

focus例。

```css
:focus-visible {
  outline: 3px dashed #111111;
  outline-offset: 4px;
}
```

## 13 実装対象コンポーネント

現在のReact構成に対する対応。

```text
App
ページ全体のレイアウトとデザインシェル

ConnectionBadge
Neubrutalist badgeへ変更

StatusOverview
Runtime Detailsとして再設計

PriceCard
主要カードとして強く再設計

ChartPanel
大きなメインチャートパネルとして再設計
```

追加候補。

```text
SystemFlowStrip
Binance Redis API WS Frontendの流れを表示する

MetricTile
状態表示を共通化する

DesignTokenPreview
学習目的で色や状態を確認できる小さな領域
```

## 14 生成AI向けプロンプト

他のAIへ画面プレビュー生成を依頼する場合は以下を使う。

```text
Create a web dashboard UI preview for BunPulse, a realtime cryptocurrency WebSocket learning project.
Use a neubrutalist visual style with thick black borders, hard offset shadows, square corners, flat high contrast colors, bold typography, and visible grid structure.
The product displays live Binance crypto ticker data for BTCUSDT, ETHUSDT, BNBUSDT, SOLUSDT, and XRPUSDT.
The layout should include a bold header, a system flow strip showing Binance to Redis to API to WebSocket to Frontend, five price cards, a large main line chart panel, and runtime status tiles.
Use an off white background, black ink borders, yellow and blue accents, green for positive movement, red for negative movement.
Keep the chart readable and not overly decorated.
Use Japanese UI labels.
The design should feel technical, educational, energetic, and production aware.
Do not create a trading order screen.
Do not include buy or sell actions.
```

## 15 完了条件

UI再設計の完了条件。

1. 5銘柄が読みやすく表示される
2. 選択銘柄が明確である
3. チャートが主役として見える
4. Binance、Redis、API、WS、Frontendの状態が理解できる
5. WebSocket学習プロジェクトであることが画面から伝わる
6. 価格変化が視覚的に伝わる
7. 画面がmobileでも破綻しない
8. テスト、typecheck、biome checkが通る
