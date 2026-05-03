import { describe, expect, test } from "bun:test";
import { loadApiConfig } from "../../apps/api/src/config";

describe("loadApiConfig", () => {
  test("デフォルト値を補完する", () => {
    const config = loadApiConfig({});

    expect(config).toEqual({
      port: 3000,
      databaseUrl: null,
      redisUrl: null,
      webOrigin: "http://localhost:5173",
      bootstrapRequireRedis: false,
    });
  });

  test("環境変数を実行設定へ変換する", () => {
    const config = loadApiConfig({
      API_PORT: "3100",
      DATABASE_URL: "postgres://bunpulse:bunpulse@localhost:5432/bunpulse",
      REDIS_URL: "redis://127.0.0.1:6379",
      WEB_ORIGIN: "http://localhost:4173",
      BOOTSTRAP_REQUIRE_REDIS: "true",
    });

    expect(config).toEqual({
      port: 3100,
      databaseUrl: "postgres://bunpulse:bunpulse@localhost:5432/bunpulse",
      redisUrl: "redis://127.0.0.1:6379",
      webOrigin: "http://localhost:4173",
      bootstrapRequireRedis: true,
    });
  });

  test("不正なportを拒否する", () => {
    expect(() =>
      loadApiConfig({
        API_PORT: "abc",
      }),
    ).toThrow("Invalid API config");
  });

  test("不正なoriginを拒否する", () => {
    expect(() =>
      loadApiConfig({
        WEB_ORIGIN: "not-a-url",
      }),
    ).toThrow("Invalid API config");
  });
});
