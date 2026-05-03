import { describe, expect, test } from "bun:test";
import type { ServerWebSocket } from "bun";
import type { ConnectionManager } from "../../../apps/api/src/ws/connectionManager";
import { createWsHandlers, normalizeWebSocketMessage } from "../../../apps/api/src/ws/wsHandlers";

type TestSocket = {
  sent: string[];
  send: (payload: string) => void;
};

const createSocket = (): TestSocket => ({
  sent: [],
  send(payload) {
    this.sent.push(payload);
  },
});

const createManager = (overrides: Partial<ConnectionManager> = {}) =>
  ({
    addClient: async () => {},
    cleanupClient: async () => {},
    touchClient: () => true,
    subscribe: async () => ({ ok: true, changed: true }),
    unsubscribe: async () => ({ ok: true, changed: true }),
    ...overrides,
  }) as ConnectionManager;

const parseSent = (socket: TestSocket) => JSON.parse(socket.sent[0] ?? "{}") as unknown;

const noopLogger = {
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
  child: () => noopLogger,
};

const createHandlers = (manager = createManager()) =>
  createWsHandlers(manager, {
    logger: noopLogger,
  });

describe("normalizeWebSocketMessage", () => {
  test("stringをそのまま返す", () => {
    expect(normalizeWebSocketMessage("hello")).toBe("hello");
  });

  test("Bufferをutf8文字列へ変換する", () => {
    expect(normalizeWebSocketMessage(Buffer.from("hello"))).toBe("hello");
  });

  test("ArrayBufferをutf8文字列へ変換する", () => {
    expect(normalizeWebSocketMessage(new TextEncoder().encode("hello").buffer)).toBe("hello");
  });

  test("非対応型はnullを返す", () => {
    expect(normalizeWebSocketMessage({ value: "hello" })).toBeNull();
  });
});

describe("createWsHandlers", () => {
  test("openで接続を登録する", async () => {
    const socket = createSocket();
    const addedSockets: unknown[] = [];
    const handlers = createHandlers(
      createManager({
        addClient: async (ws) => {
          addedSockets.push(ws);
        },
      }),
    );

    await handlers.open(socket);

    expect(addedSockets).toEqual([socket]);
  });

  test("不正なJSONへINVALID_JSONを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers();

    await handlers.message(socket, "{");

    expect(parseSent(socket)).toEqual({
      event: "error",
      code: "INVALID_JSON",
      message: "Invalid JSON message",
    });
  });

  test("不正な命令へINVALID_MESSAGEを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers();

    await handlers.message(socket, JSON.stringify({ action: "unknown" }));

    expect(parseSent(socket)).toEqual({
      event: "error",
      code: "INVALID_MESSAGE",
      message: "Invalid client command",
    });
  });

  test("pingへpongを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers();

    await handlers.message(
      socket,
      JSON.stringify({
        action: "ping",
        timestamp: 1713433821000,
      }),
    );

    expect(parseSent(socket)).toEqual({
      event: "pong",
      timestamp: 1713433821000,
    });
  });

  test("subscribe成功でsubscribedを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers();

    await handlers.message(
      socket,
      JSON.stringify({
        action: "subscribe",
        symbol: "BTCUSDT",
      }),
    );

    expect(parseSent(socket)).toEqual({
      event: "subscribed",
      symbol: "BTCUSDT",
    });
  });

  test("Buffer messageのsubscribe成功でsubscribedを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers();

    await handlers.message(
      socket,
      Buffer.from(
        JSON.stringify({
          action: "subscribe",
          symbol: "BTCUSDT",
        }),
      ),
    );

    expect(parseSent(socket)).toEqual({
      event: "subscribed",
      symbol: "BTCUSDT",
    });
  });

  test("事前parse済みmessageのsubscribe成功でsubscribedを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers();

    await handlers.message(socket, {
      action: "subscribe",
      symbol: "BTCUSDT",
    });

    expect(parseSent(socket)).toEqual({
      event: "subscribed",
      symbol: "BTCUSDT",
    });
  });

  test("subscribe失敗で対応するエラーを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers(
      createManager({
        subscribe: async () => ({ ok: false, code: "SYMBOL_NOT_ALLOWED" }),
      }),
    );

    await handlers.message(
      socket,
      JSON.stringify({
        action: "subscribe",
        symbol: "XRPUSDT",
      }),
    );

    expect(parseSent(socket)).toEqual({
      event: "error",
      code: "SYMBOL_NOT_ALLOWED",
      message: "Subscribe failed",
    });
  });

  test("unsubscribe成功でunsubscribedを返す", async () => {
    const socket = createSocket();
    const handlers = createHandlers();

    await handlers.message(
      socket,
      JSON.stringify({
        action: "unsubscribe",
        symbol: "BTCUSDT",
      }),
    );

    expect(parseSent(socket)).toEqual({
      event: "unsubscribed",
      symbol: "BTCUSDT",
    });
  });

  test("closeで接続を解放する", async () => {
    const socket = createSocket();
    const cleanedSockets: unknown[] = [];
    const handlers = createHandlers(
      createManager({
        cleanupClient: async (ws) => {
          cleanedSockets.push(ws);
        },
      }),
    );

    await handlers.close(socket as ServerWebSocket<unknown>);

    expect(cleanedSockets).toEqual([socket]);
  });
});
