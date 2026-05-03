import { describe, expect, test } from "bun:test";
import type { MarketSymbol, TickerSnapshot } from "@bunpulse/shared";
import { ConnectionManager } from "../../../apps/api/src/ws/connectionManager";

type TestSocket = {
  sent: string[];
  closed: boolean;
  send: (payload: string) => void;
  close: () => void;
};

const createSocket = (): TestSocket => ({
  sent: [],
  closed: false,
  send(payload) {
    this.sent.push(payload);
  },
  close() {
    this.closed = true;
  },
});

const createManager = () => {
  const firstSubscribed: MarketSymbol[] = [];
  const lastUnsubscribed: MarketSymbol[] = [];

  const manager = new ConnectionManager({
    onFirstSubscribe: (symbol) => {
      firstSubscribed.push(symbol);
    },
    onLastUnsubscribe: (symbol) => {
      lastUnsubscribed.push(symbol);
    },
    isSymbolAllowed: (symbol) => symbol === "BTCUSDT" || symbol === "ETHUSDT",
  });

  return {
    manager,
    firstSubscribed,
    lastUnsubscribed,
  };
};

const createSnapshot = (): TickerSnapshot => ({
  symbol: "BTCUSDT",
  price: "65123.45",
  changePercent: "2.34",
  timestamp: 1713433821000,
});

describe("ConnectionManager", () => {
  test("最初の購読でonFirstSubscribeを呼ぶ", async () => {
    const { manager, firstSubscribed } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    const result = await manager.subscribe(socket, "BTCUSDT");

    expect(result).toEqual({ ok: true, changed: true });
    expect(firstSubscribed).toEqual(["BTCUSDT"]);
  });

  test("重複購読ではonFirstSubscribeを再実行しない", async () => {
    const { manager, firstSubscribed } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    await manager.subscribe(socket, "BTCUSDT");
    const result = await manager.subscribe(socket, "BTCUSDT");

    expect(result).toEqual({ ok: true, changed: false });
    expect(firstSubscribed).toEqual(["BTCUSDT"]);
  });

  test("最後の退購読でonLastUnsubscribeを呼ぶ", async () => {
    const { manager, lastUnsubscribed } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    await manager.subscribe(socket, "BTCUSDT");
    const result = await manager.unsubscribe(socket, "BTCUSDT");

    expect(result).toEqual({ ok: true, changed: true });
    expect(lastUnsubscribed).toEqual(["BTCUSDT"]);
  });

  test("未購読symbolの退購読は副作用を起こさない", async () => {
    const { manager, lastUnsubscribed } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    const result = await manager.unsubscribe(socket, "BTCUSDT");

    expect(result).toEqual({ ok: true, changed: false });
    expect(lastUnsubscribed).toEqual([]);
  });

  test("cleanupClientで購読を解放する", async () => {
    const { manager, lastUnsubscribed } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    await manager.subscribe(socket, "BTCUSDT");
    await manager.cleanupClient(socket);

    expect(lastUnsubscribed).toEqual(["BTCUSDT"]);
  });

  test("許可されていないsymbolを拒否する", async () => {
    const { manager } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    const result = await manager.subscribe(socket, "XRPUSDT");

    expect(result).toEqual({ ok: false, code: "SYMBOL_NOT_ALLOWED" });
  });

  test("購読数が上限を超える場合は拒否する", async () => {
    const manager = new ConnectionManager({
      onFirstSubscribe: () => {},
      onLastUnsubscribe: () => {},
      isSymbolAllowed: () => true,
    });
    const socket = createSocket();

    await manager.addClient(socket);

    for (let index = 0; index < 10; index += 1) {
      const result = await manager.subscribe(socket, `ASSET${index}` as MarketSymbol);
      expect(result).toEqual({ ok: true, changed: true });
    }

    const result = await manager.subscribe(socket, "ASSET10" as MarketSymbol);

    expect(result).toEqual({ ok: false, code: "SUBSCRIPTION_LIMIT_EXCEEDED" });
  });

  test("broadcastで購読者へ送信する", async () => {
    const { manager } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    await manager.subscribe(socket, "BTCUSDT");
    await manager.broadcast("BTCUSDT", createSnapshot());

    expect(socket.sent).toHaveLength(1);
    expect(JSON.parse(socket.sent[0] ?? "{}")).toEqual({
      event: "ticker_update",
      data: createSnapshot(),
    });
  });

  test("broadcast送信失敗時は該当接続をcleanupする", async () => {
    const { manager, lastUnsubscribed } = createManager();
    const socket = {
      ...createSocket(),
      send: () => {
        throw new Error("send failed");
      },
    };

    await manager.addClient(socket);
    await manager.subscribe(socket, "BTCUSDT");
    await manager.broadcast("BTCUSDT", createSnapshot());

    expect(lastUnsubscribed).toEqual(["BTCUSDT"]);
    expect(manager.getStats()).toEqual({
      clientCount: 0,
      activeSymbolCount: 0,
    });
  });

  test("期限切れ接続を閉じる", async () => {
    const { manager, lastUnsubscribed } = createManager();
    const socket = createSocket();

    await manager.addClient(socket);
    await manager.subscribe(socket, "BTCUSDT");
    await manager.cleanupStaleClients(Date.now() + 100_000, 90_000);

    expect(socket.closed).toBe(true);
    expect(lastUnsubscribed).toEqual(["BTCUSDT"]);
  });

  test("接続数と購読中銘柄数を返す", async () => {
    const { manager } = createManager();
    const socket = createSocket();

    expect(manager.getStats()).toEqual({
      clientCount: 0,
      activeSymbolCount: 0,
    });

    await manager.addClient(socket);
    await manager.subscribe(socket, "BTCUSDT");

    expect(manager.getStats()).toEqual({
      clientCount: 1,
      activeSymbolCount: 1,
    });
  });
});
