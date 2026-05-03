import pino, { type Logger } from "pino";

export type AppLogger = Pick<Logger, "debug" | "info" | "warn" | "error" | "child">;

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
});

// モジュール単位のloggerを作成する
export const createScopedLogger = (scope: string): AppLogger => logger.child({ scope });
