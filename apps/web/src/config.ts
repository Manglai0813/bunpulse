const DEFAULT_API_BASE_URL = "http://localhost:3000";

const trimTrailingSlash = (value: string) => value.replace(/\/$/, "");

export type WebConfig = {
  apiBaseUrl: string;
  webSocketUrl: string | null;
};

// 前端実行設定を取得する
export const loadWebConfig = (env: Record<string, string | undefined>): WebConfig => {
  const apiBaseUrl = trimTrailingSlash(env.VITE_API_BASE_URL ?? DEFAULT_API_BASE_URL);
  const webSocketUrl = env.VITE_WS_URL ? trimTrailingSlash(env.VITE_WS_URL) : null;

  return {
    apiBaseUrl,
    webSocketUrl,
  };
};

export const webConfig = loadWebConfig(import.meta.env);
