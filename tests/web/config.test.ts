import { describe, expect, test } from "bun:test";
import { loadWebConfig } from "../../apps/web/src/config";

describe("loadWebConfig", () => {
  test("デフォルト値を補完する", () => {
    expect(loadWebConfig({})).toEqual({
      apiBaseUrl: "http://localhost:3000",
      webSocketUrl: null,
    });
  });

  test("環境変数を整形する", () => {
    expect(
      loadWebConfig({
        VITE_API_BASE_URL: "https://api.example.com/",
        VITE_WS_URL: "wss://stream.example.com/ws/",
      }),
    ).toEqual({
      apiBaseUrl: "https://api.example.com",
      webSocketUrl: "wss://stream.example.com/ws",
    });
  });
});
