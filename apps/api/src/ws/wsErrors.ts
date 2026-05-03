export type WsErrorMessageKey =
  | "invalidJson"
  | "invalidMessage"
  | "subscribeFailed"
  | "unsubscribeFailed";

export const wsErrorMessages: Record<WsErrorMessageKey, string> = {
  invalidJson: "Invalid JSON message",
  invalidMessage: "Invalid client command",
  subscribeFailed: "Subscribe failed",
  unsubscribeFailed: "Unsubscribe failed",
};
