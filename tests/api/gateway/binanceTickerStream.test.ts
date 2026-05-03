import { describe, expect, test } from "bun:test";
import type { MarketSymbol, TickerSnapshot } from "@bunpulse/shared";
import {
  BinanceTickerStream,
  buildBinanceMiniTickerStreamUrl,
  toBinanceMiniTickerStreamName,
} from "../../../apps/api/src/gateway/binanceTickerStream";

const noopLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
  child: () => noopLogger,
};

class FakeWebSocket {
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((event: { code: number; reason: string }) => void) | null = null;
  closed = false;

  close() {
    this.closed = true;
  }
}

describe("BinanceTickerStream helpers", () => {
  test("symbolからminiTicker stream名を作る", () => {
    expect(toBinanceMiniTickerStreamName("BTCUSDT")).toBe("btcusdt@miniTicker");
  });

  test("複数symbolからcombined stream URLを作る", () => {
    expect(buildBinanceMiniTickerStreamUrl(["BTCUSDT", "ETHUSDT"])).toBe(
      "wss://stream.binance.com:9443/stream?streams=btcusdt@miniTicker/ethusdt@miniTicker",
    );
  });
});

describe("BinanceTickerStream", () => {
  test("受信したminiTickerをsnapshotとして通知する", async () => {
    const sockets: FakeWebSocket[] = [];
    const snapshots: TickerSnapshot[] = [];
    const statuses: string[] = [];
    const stream = new BinanceTickerStream({
      symbols: ["BTCUSDT"],
      logger: noopLogger,
      reconnectDelayMs: 10_000,
      webSocketFactory: () => {
        const socket = new FakeWebSocket();
        sockets.push(socket);
        return socket as unknown as WebSocket;
      },
      onSnapshot: (snapshot) => {
        snapshots.push(snapshot);
      },
      onStatus: (status) => {
        statuses.push(status);
      },
    });

    stream.start();
    sockets[0]?.onopen?.();
    sockets[0]?.onmessage?.({
      data: JSON.stringify({
        stream: "btcusdt@miniTicker",
        data: {
          s: "BTCUSDT",
          c: "110.00",
          o: "100.00",
          E: 1713433821000,
        },
      }),
    });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(statuses).toEqual(["up"]);
    expect(snapshots).toEqual([
      {
        symbol: "BTCUSDT" as MarketSymbol,
        price: "110.00",
        changePercent: "10.00",
        timestamp: 1713433821000,
      },
    ]);

    stream.stop();
  });
});
