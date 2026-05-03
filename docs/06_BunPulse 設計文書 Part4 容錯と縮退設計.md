# BunPulse設計文書Part4

## 1 概要

この文書はBunPulseの容錯設計を定義する。
対象はデータ洪水、接続切断、上流障害、メモリリークである。
目的は小さなMVPを保ちながら、落ちにくく復旧しやすい構造にすることである。

## 2 流量制御

### 2.1 Gatewayスロットリング

Gatewayから受け取ったTickerSnapshotはsymbolごとに最新値だけを保持する。
Routingは200msごとに各symbolの最新値をRedisへ発行する。
この方式により価格カードと折線チャートの更新頻度を最大5FPS程度に抑える。

規則。

1. symbolごとに最新値を保持する。
2. 中間tickは破棄する。
3. RedisスナップショットはTTL60秒で保存する。
4. Redis発行に失敗した場合はログへ記録する。

### 2.2 描画スロットリング

React状態更新とチャート描画を分離する。
価格カードはZustand selectorで対象symbolだけを購読する。
チャートはrequestAnimationFrameで描画タイミングをまとめる。
チャート点数はMAX_CHART_POINTSで制限する。

## 3 再接続

### 3.1 クライアント再接続

WebSocketのoncloseで再接続を予約する。
onerrorは状態記録だけを行い、重複して再接続を開始しない。

再接続設定。

```text
初回 1000ms
倍率 2
最大 30000ms
jitter 0msから500ms
```

### 3.2 購読復元

ZustandのsubscribedSymbolsはフロントエンドが期待する購読状態を表す。
再接続成功後、webはsubscribedSymbolsを順番にsubscribeする。
apiからsubscribedが返った時点で実際の購読復元が成功したと判断する。

## 4 心拍

### 4.1 クライアント

webは30秒ごとにpingを送る。

```json
{ "action": "ping", "timestamp": 1713433821000 }
```

### 4.2 サーバー

apiはpingを受け取るたびにlastSeenAtを更新する。
apiはpongを返す。

```json
{ "event": "pong", "timestamp": 1713433821000 }
```

90秒間pingを受け取れない接続は閉じる。
閉じる時はcleanupClientを必ず実行する。

## 5 メモリ解放

ConnectionManagerは全ての終了経路をcleanupClientへ集約する。

対象。

1. WebSocket close
2. WebSocket send失敗
3. heartbeat timeout
4. サーバー側の明示的切断

cleanupClientで行うこと。

1. clientSubscriptionsから削除する。
2. symbolSubscribersから削除する。
3. clientMetaから削除する。
4. symbolの購読者がゼロになった場合はRedis unsubscribeを行う。

## 6 Redis購読管理

Redis購読はapiプロセス内の購読者数で判断する。
Redis全体へ現在の購読者数を問い合わせない。

規則。

1. symbolSubscribersがゼロから一になった時にsubscribeする。
2. symbolSubscribersが一からゼロになった時にunsubscribeする。
3. subscribeとunsubscribeは冪等に扱う。

## 7 上流障害

GatewayがBinance切断を検知した場合、system channelへsource_statusを発行する。

```json
{
  "event": "source_status",
  "source": "binance",
  "status": "down",
  "timestamp": 1713433821000
}
```

再接続に成功した場合はupを発行する。

```json
{
  "event": "source_status",
  "source": "binance",
  "status": "up",
  "timestamp": 1713433821000
}
```

webはdownを受け取った場合、価格を古い状態として扱う。
価格の古さはticker.timestampと現在時刻の差でも判定する。

## 8 MVPで扱わないこと

1. 複数ノード間の接続共有
2. 接続移動
3. 専用メッセージキュー
4. 標準K線集計
5. 大規模監視基盤
