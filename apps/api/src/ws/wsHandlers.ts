import {
  type ClientCommand,
  type ServerEvent,
  type WsErrorCode,
  clientCommandSchema,
} from "@bunpulse/shared";
import type { ServerWebSocket } from "bun";
import { type AppLogger, createScopedLogger } from "../logger";
import type { ConnectionManager } from "./connectionManager";
import { wsErrorMessages } from "./wsErrors";
import { toClientSocket } from "./wsRuntime";

type WsHandlers = {
  open: (ws: unknown) => Promise<void>;
  message: (ws: unknown, message: unknown) => Promise<void>;
  close: (ws: unknown) => Promise<void>;
};

export type WsHandlersOptions = {
  logger: AppLogger;
};

const defaultWsHandlersOptions: WsHandlersOptions = {
  logger: createScopedLogger("ws"),
};

// WebSocket messageをJSON文字列へ正規化する
export const normalizeWebSocketMessage = (message: unknown): string | null => {
  if (typeof message === "string") return message;

  if (message instanceof ArrayBuffer) {
    return Buffer.from(message).toString("utf8");
  }

  if (ArrayBuffer.isView(message)) {
    return Buffer.from(message.buffer, message.byteOffset, message.byteLength).toString("utf8");
  }

  return null;
};

// サーバーイベントを送信する
const sendEvent = (ws: ServerWebSocket<unknown>, event: ServerEvent) => {
  ws.send(JSON.stringify(event));
};

// WebSocketエラーイベントを送信する
const sendError = (ws: ServerWebSocket<unknown>, code: WsErrorCode, message: string) => {
  sendEvent(ws, {
    event: "error",
    code,
    message,
  });
};

const handlePingCommand = async (
  connectionManager: ConnectionManager,
  socket: ServerWebSocket<unknown>,
  command: Extract<ClientCommand, { action: "ping" }>,
) => {
  connectionManager.touchClient(socket);
  sendEvent(socket, {
    event: "pong",
    timestamp: command.timestamp,
  });
};

const handleSubscribeCommand = async (
  connectionManager: ConnectionManager,
  socket: ServerWebSocket<unknown>,
  command: Extract<ClientCommand, { action: "subscribe" }>,
  wsLogger: AppLogger,
) => {
  const result = await connectionManager.subscribe(socket, command.symbol);

  if (!result.ok) {
    const code = result.code === "CLIENT_NOT_FOUND" ? "INTERNAL_ERROR" : result.code;
    wsLogger.warn({ symbol: command.symbol, code }, "ws_subscribe_failed");
    sendError(socket, code, wsErrorMessages.subscribeFailed);
    return;
  }

  sendEvent(socket, {
    event: "subscribed",
    symbol: command.symbol,
  });
};

const handleUnsubscribeCommand = async (
  connectionManager: ConnectionManager,
  socket: ServerWebSocket<unknown>,
  command: Extract<ClientCommand, { action: "unsubscribe" }>,
  wsLogger: AppLogger,
) => {
  const result = await connectionManager.unsubscribe(socket, command.symbol);

  if (!result.ok) {
    wsLogger.warn({ symbol: command.symbol }, "ws_unsubscribe_failed");
    sendError(socket, "INTERNAL_ERROR", wsErrorMessages.unsubscribeFailed);
    return;
  }

  sendEvent(socket, {
    event: "unsubscribed",
    symbol: command.symbol,
  });
};

// WebSocketルート用ハンドラを生成する
export const createWsHandlers = (
  connectionManager: ConnectionManager,
  options: WsHandlersOptions = defaultWsHandlersOptions,
): WsHandlers => {
  const wsLogger = options.logger;

  return {
    open: async (ws) => {
      const socket = toClientSocket(ws);
      await connectionManager.addClient(socket);
      wsLogger.info("ws_client_open");
    },

    message: async (ws, message) => {
      const socket = toClientSocket(ws);
      const rawMessage = normalizeWebSocketMessage(message);

      if (!rawMessage && (message === null || typeof message !== "object")) {
        wsLogger.warn({ reason: "empty_or_non_string" }, "ws_message_ignored");
        return;
      }

      let parsedJson: unknown = rawMessage ? undefined : message;

      if (rawMessage) {
        try {
          parsedJson = JSON.parse(rawMessage) as unknown;
        } catch {
          wsLogger.warn({ reason: "invalid_json" }, "ws_message_rejected");
          sendError(socket, "INVALID_JSON", wsErrorMessages.invalidJson);
          return;
        }
      }

      const parsedCommand = clientCommandSchema.safeParse(parsedJson);
      if (!parsedCommand.success) {
        wsLogger.warn({ reason: "invalid_command" }, "ws_message_rejected");
        sendError(socket, "INVALID_MESSAGE", wsErrorMessages.invalidMessage);
        return;
      }

      const command = parsedCommand.data;

      if (command.action === "ping") {
        await handlePingCommand(connectionManager, socket, command);
        return;
      }

      if (command.action === "subscribe") {
        await handleSubscribeCommand(connectionManager, socket, command, wsLogger);
        return;
      }

      await handleUnsubscribeCommand(connectionManager, socket, command, wsLogger);
    },

    close: async (ws) => {
      const socket = toClientSocket(ws);
      await connectionManager.cleanupClient(socket);
      wsLogger.info("ws_client_close");
    },
  };
};
