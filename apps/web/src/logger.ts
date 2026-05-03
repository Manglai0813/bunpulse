type WebLogPayload = Record<string, unknown>;

type WebLogger = {
  error: (event: string, payload: WebLogPayload) => void;
};

const normalizeErrorPayload = (payload: WebLogPayload): WebLogPayload => ({
  ...payload,
  error:
    payload.error instanceof Error
      ? {
          name: payload.error.name,
          message: payload.error.message,
          stack: payload.error.stack,
        }
      : payload.error,
});

export const webLogger: WebLogger = {
  // ブラウザ側のログ出力を一箇所に集約する
  error: (event, payload) => {
    console.error(event, normalizeErrorPayload(payload));
  },
};
